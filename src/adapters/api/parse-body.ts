import * as z from 'zod/v4'
import { err, ok, Result } from '@/src/core/shared/result'

export type InvalidRequest = { readonly kind: 'invalid-request'; readonly message: string }

const NOT_AN_OBJECT = 'Le corps de la requête doit être un objet JSON'

const invalidRequest = (message: string): InvalidRequest => ({ kind: 'invalid-request', message })

export const parseBody = <T>(schema: z.ZodType<T>, body: unknown): Result<T, InvalidRequest> => {
    const json = typeof body === 'string' ? parseJson(body) : body
    const result = schema.safeParse(json)
    if (result.success) return ok(result.data)

    const field = result.error.issues[0].path.join('.')
    return err(invalidRequest(field ? `Champ invalide : ${field}` : NOT_AN_OBJECT))
}

const parseJson = (text: string): unknown => {
    try {
        return JSON.parse(text)
    } catch {
        return undefined
    }
}
