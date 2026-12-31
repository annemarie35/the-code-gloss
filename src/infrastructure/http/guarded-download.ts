import http, { type IncomingMessage } from 'http'
import https from 'https'
import { isIP } from 'net'
import { err, ok, Result } from '@/src/core/shared/result'
import { BlockedAddressError, guardedLookup, isPublicAddress } from '@/src/infrastructure/http/address-guard'

export type DownloadFailure = { kind: 'too-large' | 'refused-content-type' | 'unavailable'; reason: string }

export type GuardedDownloadOptions = {
    lookup?: Parameters<typeof guardedLookup>[0]
    isAllowedAddress?: (ip: string) => boolean
    timeoutMs?: number
    maxBytes: number
    maxRedirects?: number
    accept: string
    userAgent: string
    acceptsContentType?: (contentType: string) => boolean
}

const REDIRECT_STATUSES = [301, 302, 303, 307, 308]

class DownloadError extends Error {
    constructor(
        readonly kind: DownloadFailure['kind'],
        message: string
    ) {
        super(message)
    }
}

export const guardedDownload = ({
    lookup,
    isAllowedAddress = isPublicAddress,
    timeoutMs = 5_000,
    maxBytes,
    maxRedirects = 3,
    accept,
    userAgent,
    acceptsContentType = () => true
}: GuardedDownloadOptions) => {
    const safeLookup = guardedLookup(lookup, isAllowedAddress)

    const checkTarget = (url: URL) => {
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            throw new DownloadError('unavailable', `protocole refusé : ${url.protocol}`)
        }
        // A literal IP is never resolved, so the lookup guard does not see it: check it here
        const host = url.hostname.replace(/^\[|\]$/g, '')
        if (isIP(host) && !isAllowedAddress(host)) throw new BlockedAddressError(host, host)
    }

    const get = (url: URL, signal: AbortSignal) =>
        new Promise<IncomingMessage>((resolve, reject) => {
            const client = url.protocol === 'https:' ? https : http
            const request = client.request(url, {
                method: 'GET',
                agent: false, // no pooled socket: every connection goes through the guarded lookup
                lookup: safeLookup,
                signal,
                headers: { Accept: accept, 'User-Agent': userAgent }
            })
            request.on('response', resolve)
            request.on('error', reject)
            request.end()
        })

    const readBody = async (response: IncomingMessage): Promise<Buffer> => {
        if (Number(response.headers['content-length']) > maxBytes) {
            response.destroy()
            throw new DownloadError('too-large', `contenu trop gros : plus de ${maxBytes} octets annoncés`)
        }
        const chunks: Buffer[] = []
        let size = 0
        for await (const chunk of response) {
            size += chunk.length
            if (size > maxBytes) {
                response.destroy()
                throw new DownloadError('too-large', `contenu trop gros : plus de ${maxBytes} octets`)
            }
            chunks.push(chunk)
        }
        return Buffer.concat(chunks)
    }

    const follow = async (startUrl: string, signal: AbortSignal): Promise<Buffer> => {
        let url = new URL(startUrl)
        for (let hop = 0; hop <= maxRedirects; hop++) {
            checkTarget(url)
            const response = await get(url, signal)
            const status = response.statusCode ?? 0

            if (REDIRECT_STATUSES.includes(status)) {
                response.resume()
                const location = response.headers.location
                if (!location) throw new DownloadError('unavailable', `redirection ${status} sans Location`)
                url = new URL(location, url) // every hop is checked again at the top of the loop
                continue
            }
            if (status < 200 || status >= 300) {
                response.resume()
                throw new DownloadError('unavailable', `statut HTTP ${status}`)
            }
            const contentType = response.headers['content-type'] ?? ''
            if (!acceptsContentType(contentType)) {
                response.resume()
                throw new DownloadError('refused-content-type', `type de contenu refusé : ${contentType || 'absent'}`)
            }
            return readBody(response)
        }
        throw new DownloadError('unavailable', `trop de redirections (plus de ${maxRedirects})`)
    }

    return async (url: string): Promise<Result<Buffer, DownloadFailure>> => {
        const signal = AbortSignal.timeout(timeoutMs)
        try {
            return ok(await follow(url, signal))
        } catch (error) {
            if (signal.aborted) return err({ kind: 'unavailable', reason: `délai dépassé (${timeoutMs} ms)` })
            if (error instanceof DownloadError) return err({ kind: error.kind, reason: error.message })
            return err({ kind: 'unavailable', reason: error instanceof Error ? error.message : String(error) })
        }
    }
}
