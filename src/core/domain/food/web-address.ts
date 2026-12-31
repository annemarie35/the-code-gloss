import { err, ok, Result } from '@/src/core/shared/result'

export const MAX_WEB_ADDRESS_LENGTH = 2000

export type WebAddressProblem = 'unreadable' | 'not-http' | 'too-long'

const ALLOWED_PROTOCOLS = ['http:', 'https:']

export const checkWebAddress = (address: string): Result<string, WebAddressProblem> => {
    let parsed: URL
    try {
        parsed = new URL(address)
    } catch {
        return err('unreadable')
    }
    if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) return err('not-http')
    if (parsed.href.length > MAX_WEB_ADDRESS_LENGTH) return err('too-long')
    return ok(parsed.href)
}
