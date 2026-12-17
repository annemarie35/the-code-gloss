import { describe, expect, it } from 'vitest'
import { revisionSheetErrorStatus } from '@/src/adapters/api/revision-sheet-error-status'

describe('revisionSheetErrorStatus', () => {
    it.each([
        ['invalid-language', 400],
        ['glose-not-found', 404],
        ['assistant-unavailable', 502]
    ] as const)('should answer %s with %i', (kind, status) => {
        expect(revisionSheetErrorStatus[kind]).toBe(status)
    })
})
