// @vitest-environment node
import Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { failureReasonOf, stopReasonOf } from '@/src/infrastructure/claude/claude-failure'

const messageStoppedOn = (stop_reason: string, stop_details: unknown = null) =>
    ({ stop_reason, stop_details }) as Anthropic.Beta.BetaMessage

describe('claude failure reasons, for the logs', () => {
    it('should give the name, the status and the message of an API error, the status once', () => {
        const error = Anthropic.APIError.generate(
            401,
            { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } },
            undefined,
            new Headers()
        )

        expect(failureReasonOf(error)).toBe('AuthenticationError: 401 invalid x-api-key')
    })

    it('should give the request id of an API error, for the Anthropic support', () => {
        const error = Anthropic.APIError.generate(
            529,
            { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } },
            undefined,
            new Headers({ 'request-id': 'req_011verify' })
        )

        expect(failureReasonOf(error)).toBe('OverloadedError: 529 Overloaded (request req_011verify)')
    })

    it('should give the status and the request id of an API error without body once', () => {
        const error = Anthropic.APIError.generate(
            500,
            undefined,
            'status code (no body)',
            new Headers({ 'request-id': 'req_011verify' })
        )

        expect(failureReasonOf(error)).toBe(
            'InternalServerError: 500 status code (no body) (request_id: req_011verify)'
        )
    })

    it('should give a connection error without a missing status', () => {
        const error = new Anthropic.APIConnectionError({ message: 'Connection error.' })

        expect(failureReasonOf(error)).toBe('APIConnectionError: Connection error.')
    })

    it('should give the name and the message of any other error', () => {
        expect(failureReasonOf(new TypeError('fetch failed'))).toBe('TypeError: fetch failed')
    })

    it('should give a thrown value that is not an error as text', () => {
        expect(failureReasonOf('boom')).toBe('boom')
    })

    it('should give the category of a refusal', () => {
        expect(stopReasonOf(messageStoppedOn('refusal', { type: 'refusal', category: 'cyber' }))).toBe('refusal cyber')
    })

    it('should say when a refusal has no category', () => {
        expect(stopReasonOf(messageStoppedOn('refusal', { type: 'refusal', category: null }))).toBe(
            'refusal without category'
        )
    })

    it('should name any other stop reason', () => {
        expect(stopReasonOf(messageStoppedOn('max_tokens'))).toBe('stopped on max_tokens')
    })
})
