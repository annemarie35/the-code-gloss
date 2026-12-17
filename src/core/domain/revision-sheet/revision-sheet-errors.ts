import { AssistantUnavailable } from '@/src/core/domain/question/question-errors'

export type GloseNotFound = { readonly kind: 'glose-not-found'; readonly message: string; readonly id: number }
export type InvalidLanguage = { readonly kind: 'invalid-language'; readonly message: string }
export type RevisionSheetError = GloseNotFound | InvalidLanguage | AssistantUnavailable

export const gloseNotFound = (id: number): GloseNotFound => ({
    kind: 'glose-not-found',
    message: `Glose introuvable : ${id}`,
    id
})

export const invalidLanguage = (): InvalidLanguage => ({
    kind: 'invalid-language',
    message: 'La langue de la fiche doit être fr ou en'
})
