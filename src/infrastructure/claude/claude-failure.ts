import Anthropic from '@anthropic-ai/sdk'

export const failureReasonOf = (error: unknown): string =>
    error instanceof Error ? `${error.name}: ${messageOf(error)}` : String(error)

const messageOf = (error: Error): string =>
    error instanceof Anthropic.APIError && error.apiMessage
        ? `${error.status} ${error.apiMessage}${requestOf(error)}`
        : error.message

const requestOf = (error: Anthropic.APIError): string => (error.requestID ? ` (request ${error.requestID})` : '')

export const stopReasonOf = (message: Anthropic.Beta.BetaMessage): string =>
    message.stop_reason === 'refusal'
        ? `refusal ${message.stop_details?.category ?? 'without category'}`
        : `stopped on ${message.stop_reason}`
