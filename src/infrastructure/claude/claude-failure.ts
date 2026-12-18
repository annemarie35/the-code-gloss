import Anthropic from '@anthropic-ai/sdk'

export const failureReasonOf = (error: unknown): string => {
    if (error instanceof Anthropic.APIError && error.apiMessage) {
        return `${error.name}: ${error.status} ${error.apiMessage}`
    }
    return error instanceof Error ? `${error.name}: ${error.message}` : String(error)
}

export const stopReasonOf = (message: Anthropic.Beta.BetaMessage): string =>
    message.stop_reason === 'refusal'
        ? `refusal ${message.stop_details?.category ?? 'without category'}`
        : `stopped on ${message.stop_reason}`
