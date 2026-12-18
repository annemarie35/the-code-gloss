import { RevisionSheetError } from '@/src/core/domain/revision-sheet/revision-sheet-errors'

export const revisionSheetErrorStatus = {
    'invalid-language': 400,
    'glose-not-found': 404,
    'assistant-unavailable': 502
} as const satisfies Record<RevisionSheetError['kind'], number>
