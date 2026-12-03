import { describe, expectTypeOf, it } from 'vitest'
import { GlossaryAssistant } from '@/src/core/ports/glossary-assistant'
import { AssistantUnavailable } from '@/src/core/domain/question/question-errors'
import { Result } from '@/src/core/shared/result'

describe('GlossaryAssistant', () => {
    it('should answer a question from the gloses, or say it is unavailable', () => {
        expectTypeOf<GlossaryAssistant['answer']>().parameter(0).toEqualTypeOf<string>()
        expectTypeOf<GlossaryAssistant['answer']>().returns.resolves.toEqualTypeOf<
            Result<string, AssistantUnavailable>
        >()
    })
})
