import { AssistantUnavailable } from '@/src/core/domain/question/question-errors'
import { Result } from '@/src/core/shared/result'

export interface GlossaryAssistant {
    answer(question: string): Promise<Result<string, AssistantUnavailable>>
}
