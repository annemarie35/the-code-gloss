import Anthropic from '@anthropic-ai/sdk'

export const failureReasonOf = (error: unknown): string => {
    if (!(error instanceof Error)) return String(error)
    const reason = `${error.name}: ${apiErrorMessageOf(error)}`
    return error instanceof Anthropic.APIError && error.requestID ? `${reason} (request ${error.requestID})` : reason
}

const apiErrorMessageOf = (error: Error): string =>
    error instanceof Anthropic.APIError && error.apiMessage ? `${error.status} ${error.apiMessage}` : error.message

export const stopReasonOf = (message: Anthropic.Beta.BetaMessage): string =>
    message.stop_reason === 'refusal'
        ? `refusal ${message.stop_details?.category ?? 'without category'}`
        : `stopped on ${message.stop_reason}`
