import { err, ok, Result } from '@/src/core/shared/result'

// The API answers an error with { error, code } (ADR 003): code is what the caller decides on, never the text
export type HttpError = { kind: 'http'; status: number; code?: string; message: string } | { kind: 'network' }

type HttpRequestOptions = { method: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: string }

const UNREADABLE = Symbol('unreadable body')

export const httpRequest = async <T>(
    url: string,
    { method, body }: HttpRequestOptions
): Promise<Result<T, HttpError>> => {
    const logFailure = (cause: unknown) => console.error(`[code-gloss http-client] ${method} ${url}`, cause)

    let response: Response
    try {
        response = await fetch(url, { method, headers: { Accept: 'application/json' }, mode: 'cors', body })
    } catch (cause) {
        logFailure(cause)
        return err({ kind: 'network' })
    }

    const payload = await response.json().catch((cause) => {
        if (response.ok) logFailure(cause)
        return UNREADABLE
    })
    if (response.ok) {
        if (payload === UNREADABLE)
            return err({ kind: 'http', status: response.status, message: 'Réponse illisible du serveur' })
        return ok(payload as T)
    }
    const error: HttpError = {
        kind: 'http',
        status: response.status,
        ...readApiError(payload, response.status)
    }
    if (response.status >= 500) logFailure(error)
    return err(error)
}

export const messageOf = (error: HttpError, fallback: string): string =>
    error.kind === 'http' && error.code ? error.message : fallback

const readApiError = (payload: unknown, status: number): { code?: string; message: string } => {
    if (typeof payload !== 'object' || payload === null) return { message: `Erreur HTTP ${status}` }
    const { error, code } = payload as { error?: unknown; code?: unknown }
    if (typeof error !== 'string') return { message: `Erreur HTTP ${status}` }
    return typeof code === 'string' ? { code, message: error } : { message: error }
}
