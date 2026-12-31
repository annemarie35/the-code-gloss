import * as z from 'zod/v4'
import { err, ok, Result } from '@/src/core/shared/result'

export type InvalidRequest = { readonly kind: 'invalid-request'; readonly message: string }

export type BodyMessages = { notAnObject: string; invalidField: (field: string) => string }

const FRENCH_BODY_MESSAGES: BodyMessages = {
    notAnObject: 'Le corps de la requête doit être un objet JSON',
    invalidField: (field) => `Champ invalide : ${field}`
}

export const ENGLISH_BODY_MESSAGES: BodyMessages = {
    notAnObject: 'The body of the request must be a JSON object',
    invalidField: (field) => `Invalid field: ${field}`
}

const invalidRequest = (message: string): InvalidRequest => ({ kind: 'invalid-request', message })

export const parseBody = <T>(
    schema: z.ZodType<T>,
    body: unknown,
    messages: BodyMessages = FRENCH_BODY_MESSAGES
): Result<T, InvalidRequest> => {
    const json = typeof body === 'string' ? parseJson(body) : body
    const result = schema.safeParse(json)
    if (result.success) return ok(result.data)

    const field = result.error.issues[0].path.join('.')
    return err(invalidRequest(field ? messages.invalidField(field) : messages.notAnObject))
}

const parseJson = (text: string): unknown => {
    try {
        return JSON.parse(text)
    } catch {
        return undefined
    }
}
