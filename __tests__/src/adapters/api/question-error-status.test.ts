import { describe, expect, expectTypeOf, it } from 'vitest'
import { questionErrorStatus } from '@/src/adapters/api/question-error-status'
import { QuestionError } from '@/src/core/domain/question/question-errors'

describe('questionErrorStatus', () => {
    it.each([
        ['invalid-question', 400],
        ['assistant-unavailable', 502]
    ] as const)('should answer %s with %i', (kind, status) => {
        expect(questionErrorStatus[kind]).toBe(status)
    })

    it('should give a status to every kind of question error, and to nothing else', () => {
        expectTypeOf<keyof typeof questionErrorStatus>().toEqualTypeOf<QuestionError['kind']>()
    })
})
