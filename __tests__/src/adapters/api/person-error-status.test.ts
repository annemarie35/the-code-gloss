import { describe, expect, it } from 'vitest'
import { personErrorStatus } from '@/src/adapters/api/person-error-status'

describe('personErrorStatus', () => {
    it('should answer invalid-person with 400', () => {
        expect(personErrorStatus['invalid-person']).toBe(400)
    })
})
