import { httpRequest } from '@/src/client/api/http-client'
import type { RevisionSheetLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-language'

const FALLBACK = 'Une erreur est survenue en générant la fiche de révision'

export async function generateRevisionSheet(
    gloseId: number,
    language: RevisionSheetLanguage
): Promise<RevisionSheetResponse> {
    const result = await httpRequest<{ revisionSheet: string }>(`/api/gloses/${gloseId}/revision-sheet`, {
        method: 'POST',
        body: JSON.stringify({ language })
    })
    if (!result.ok) {
        const { error } = result
        if (error.kind === 'http' && error.code) return { revisionSheet: null, error: error.message, code: error.code }
        return { revisionSheet: null, error: FALLBACK }
    }
    return { revisionSheet: result.value.revisionSheet, error: null }
}

export type RevisionSheetResponse =
    { revisionSheet: string; error: null } | { revisionSheet: null; error: string; code?: string }
