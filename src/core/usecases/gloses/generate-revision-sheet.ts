import { gloseNotFound, RevisionSheetError } from '@/src/core/domain/revision-sheet/revision-sheet-errors'
import { parseRevisionSheetLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-language'
import { GloseRepository } from '@/src/core/ports/glose-repository'
import { RevisionSheetWriter } from '@/src/core/ports/revision-sheet-writer'
import { err, Result } from '@/src/core/shared/result'

type Deps = { gloseRepository: GloseRepository; revisionSheetWriter: RevisionSheetWriter }

export type RevisionSheetRequest = { id: number; language?: string }

export const generateRevisionSheet =
    ({ gloseRepository, revisionSheetWriter }: Deps) =>
    async ({ id, language }: RevisionSheetRequest): Promise<Result<string, RevisionSheetError>> => {
        const parsedLanguage = parseRevisionSheetLanguage(language)
        if (!parsedLanguage.ok) return parsedLanguage

        const glose = await gloseRepository.findById(id)
        if (!glose) return err(gloseNotFound(id))

        return revisionSheetWriter.write(glose, parsedLanguage.value)
    }
