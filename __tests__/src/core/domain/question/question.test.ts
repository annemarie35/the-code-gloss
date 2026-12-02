import { describe, expect, it } from 'vitest'
import { MAX_QUESTION_LENGTH } from '@/src/core/domain/question/question'

describe('question', () => {
    it('should keep a question to 500 characters, the limit shared by the page and the use case', () => {
        expect(MAX_QUESTION_LENGTH).toBe(500)
    })
})
