import { describe, expect, expectTypeOf, it } from 'vitest'
import { assistantUnavailable, type QuestionError, questionInvalid } from '@/src/core/domain/question/question-errors'

describe('question errors as values', () => {
    it('questionInvalid should carry the reason the question is refused', () => {
        expect(questionInvalid('La question est obligatoire')).toEqual({
            kind: 'invalid-question',
            message: 'La question est obligatoire'
        })
    })

    it('assistantUnavailable should keep the reason for the logs, out of the message', () => {
        const error = assistantUnavailable('429 rate_limit_error')

        expect(error).toEqual({
            kind: 'assistant-unavailable',
            message: "L'assistant ne peut pas répondre pour le moment",
            reason: '429 rate_limit_error'
        })
        expect(error.message).not.toContain('429')
    })

    it('QuestionError should list exactly the two kinds of the question box (ADR 003)', () => {
        expectTypeOf<QuestionError['kind']>().toEqualTypeOf<'invalid-question' | 'assistant-unavailable'>()
    })
})
