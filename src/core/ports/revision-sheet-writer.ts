import { GloseComplete } from '@/src/core/domain/models/Glose'
import { AssistantUnavailable } from '@/src/core/domain/question/question-errors'
import { RevisionSheetLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-language'
import { Result } from '@/src/core/shared/result'

export interface RevisionSheetWriter {
    write(glose: GloseComplete, language: RevisionSheetLanguage): Promise<Result<string, AssistantUnavailable>>
}
