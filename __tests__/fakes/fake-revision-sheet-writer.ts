import { GloseComplete } from '@/src/core/domain/models/Glose'
import { AssistantUnavailable } from '@/src/core/domain/question/question-errors'
import { RevisionSheetLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-language'
import { RevisionSheetWriter } from '@/src/core/ports/revision-sheet-writer'
import { err, ok } from '@/src/core/shared/result'

type WriteRequest = { glose: GloseComplete; language: RevisionSheetLanguage }

export const fakeRevisionSheetWriter = (
    reply: string | AssistantUnavailable
): RevisionSheetWriter & { requests: WriteRequest[] } => {
    const requests: WriteRequest[] = []
    return {
        requests,
        async write(glose, language) {
            requests.push({ glose, language })
            return typeof reply === 'string' ? ok(reply) : err(reply)
        }
    }
}
