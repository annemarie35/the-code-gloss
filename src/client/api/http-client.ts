import { err, ok, Result } from '@/src/core/shared/result'

// The API answers an error with { error, code } (ADR 003): code is what the caller decides on, never the text
export type HttpError = { kind: 'http'; status: number; code?: string; message: string } | { kind: 'network' }

type HttpRequestOptions = { method: 'GET' | 'POST' | 'DELETE'; body?: string }

const UNREADABLE = Symbol('unreadable body')

export const httpRequest = async <T>(
    url: string,
    { method, body }: HttpRequestOptions
): Promise<Result<T, HttpError>> => {
    let response: Response
    try {
        response = await fetch(url, { method, headers: { Accept: 'application/json' }, mode: 'cors', body })
    } catch {
        return err({ kind: 'network' })
    }

    const payload = await response.json().catch(() => UNREADABLE)
    if (response.ok) {
        if (payload === UNREADABLE)
            return err({ kind: 'http', status: response.status, message: 'Réponse illisible du serveur' })
        return ok(payload as T)
    }
    return err({ kind: 'http', status: response.status, ...readApiError(payload, response.status) })
}

const readApiError = (payload: unknown, status: number): { code?: string; message: string } => {
    if (typeof payload !== 'object' || payload === null) return { message: `Erreur HTTP ${status}` }
    const { error, code } = payload as { error?: unknown; code?: unknown }
    if (typeof error !== 'string') return { message: `Erreur HTTP ${status}` }
    return typeof code === 'string' ? { code, message: error } : { message: error }
}
