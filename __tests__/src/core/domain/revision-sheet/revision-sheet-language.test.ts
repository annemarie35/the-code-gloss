import { describe, expect, it } from 'vitest'
import {
    parseRevisionSheetLanguage,
    REVISION_SHEET_LANGUAGES
} from '@/src/core/domain/revision-sheet/revision-sheet-language'
import { invalidLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-errors'
import { err, ok } from '@/src/core/shared/result'

describe('revision sheet language', () => {
    it('should write a sheet in French or in English', () => {
        expect(REVISION_SHEET_LANGUAGES).toEqual(['fr', 'en'])
    })

    it.each(['fr', 'en'] as const)('should accept %s', (language) => {
        expect(parseRevisionSheetLanguage(language)).toEqual(ok(language))
    })

    it('should write the sheet in French when no language is asked for', () => {
        expect(parseRevisionSheetLanguage(undefined)).toEqual(ok('fr'))
    })

    it.each(['', 'de', 'FR', ' fr', 'french'])('should refuse %j', (language) => {
        expect(parseRevisionSheetLanguage(language)).toEqual(err(invalidLanguage()))
    })
})
