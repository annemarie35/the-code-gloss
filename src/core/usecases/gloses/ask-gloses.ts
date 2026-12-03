import { GlossaryAssistant } from '@/src/core/ports/glossary-assistant'
import { QuestionError, questionInvalid } from '@/src/core/domain/question/question-errors'
import { err, Result } from '@/src/core/shared/result'
import { MAX_QUESTION_LENGTH } from '@/src/core/domain/question/question'

type Deps = { glossaryAssistant: GlossaryAssistant }

export const askGloses =
    ({ glossaryAssistant }: Deps) =>
    async (rawQuestion: string): Promise<Result<string, QuestionError>> => {
        const question = rawQuestion.trim()
        if (!question) return err(questionInvalid('La question est obligatoire'))
        if (question.length > MAX_QUESTION_LENGTH) {
            return err(questionInvalid(`La question ne doit pas dépasser ${MAX_QUESTION_LENGTH} caractères`))
        }
        return glossaryAssistant.answer(question)
    }
