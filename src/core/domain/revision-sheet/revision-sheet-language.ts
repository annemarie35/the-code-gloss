import { InvalidLanguage, invalidLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-errors'
import { err, ok, Result } from '@/src/core/shared/result'

export const REVISION_SHEET_LANGUAGES = ['fr', 'en'] as const

export type RevisionSheetLanguage = (typeof REVISION_SHEET_LANGUAGES)[number]

const DEFAULT_LANGUAGE: RevisionSheetLanguage = 'fr'

const isRevisionSheetLanguage = (language: string): language is RevisionSheetLanguage =>
    (REVISION_SHEET_LANGUAGES as readonly string[]).includes(language)

export const parseRevisionSheetLanguage = (
    language: string | undefined
): Result<RevisionSheetLanguage, InvalidLanguage> => {
    if (language === undefined) return ok(DEFAULT_LANGUAGE)
    return isRevisionSheetLanguage(language) ? ok(language) : err(invalidLanguage())
}
