import { describe, expect, it } from 'vitest'
import { invalidPerson } from '@/src/core/domain/person/person-errors'

describe('person errors', () => {
    it('should build an invalid person error with its message', () => {
        expect(invalidPerson('Le prénom est obligatoire')).toEqual({
            kind: 'invalid-person',
            message: 'Le prénom est obligatoire'
        })
    })
})
