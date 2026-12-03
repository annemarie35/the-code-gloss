export type QuestionInvalid = { readonly kind: 'invalid-question'; readonly message: string }
export type AssistantUnavailable = {
    readonly kind: 'assistant-unavailable'
    readonly message: string
    readonly reason: string
}
export type QuestionError = QuestionInvalid | AssistantUnavailable

export const questionInvalid = (message: string): QuestionInvalid => ({ kind: 'invalid-question', message })

export const assistantUnavailable = (reason: string): AssistantUnavailable => ({
    kind: 'assistant-unavailable',
    message: "L'assistant ne peut pas répondre pour le moment",
    reason
})
