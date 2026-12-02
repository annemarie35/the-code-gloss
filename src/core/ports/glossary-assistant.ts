import { AssistantUnavailable } from '@/src/core/domain/question/question-errors'
import { Result } from '@/src/core/shared/result'

export interface GlossaryAssistant {
    /** Answer in plain text, built from the gloses only, or why no answer could be given. */
    answer(question: string): Promise<Result<string, AssistantUnavailable>>
}
