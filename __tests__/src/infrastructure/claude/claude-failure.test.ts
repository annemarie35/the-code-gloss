// @vitest-environment node
import Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { failureReasonOf, stopReasonOf } from '@/src/infrastructure/claude/claude-failure'

const messageStoppedOn = (stop_reason: string, stop_details: unknown = null) =>
    ({ stop_reason, stop_details }) as Anthropic.Beta.BetaMessage

describe('claude failure reasons, for the logs', () => {
    it('should give the status and the message of an API error', () => {
        const error = Anthropic.APIError.generate(
            529,
            { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } },
            'Overloaded',
            new Headers()
        )

        expect(failureReasonOf(error)).toContain('529')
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
