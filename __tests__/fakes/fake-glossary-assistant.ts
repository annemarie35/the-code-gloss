import { GlossaryAssistant } from '@/src/core/ports/glossary-assistant'
import { AssistantUnavailable } from '@/src/core/domain/question/question-errors'
import { err, ok } from '@/src/core/shared/result'

export const fakeGlossaryAssistant = (
    reply: string | AssistantUnavailable
): GlossaryAssistant & { askedQuestions: string[] } => {
    const askedQuestions: string[] = []
    return {
        askedQuestions,
        async answer(question) {
            askedQuestions.push(question)
            return typeof reply === 'string' ? ok(reply) : err(reply)
        }
    }
}
