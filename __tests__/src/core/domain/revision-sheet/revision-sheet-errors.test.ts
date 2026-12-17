import { describe, expect, it } from 'vitest'
import { gloseNotFound, invalidLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-errors'

describe('revision sheet errors as values', () => {
    it('gloseNotFound should name the glose that does not exist', () => {
        expect(gloseNotFound(42)).toEqual({
            kind: 'glose-not-found',
            message: 'Glose introuvable : 42',
            id: 42
        })
    })

    it('invalidLanguage should list the languages a sheet can be written in', () => {
        expect(invalidLanguage()).toEqual({
            kind: 'invalid-language',
            message: 'La langue de la fiche doit être fr ou en'
        })
    })
})
