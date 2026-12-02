import { QuestionError } from '@/src/core/domain/question/question-errors'

// The only place where a question error becomes an HTTP status (ADR 003): a kind without a status fails type-check
export const questionErrorStatus = {
    'invalid-question': 400,
    'assistant-unavailable': 502
} as const satisfies Record<QuestionError['kind'], number>
