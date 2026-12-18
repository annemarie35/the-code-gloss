import Anthropic from '@anthropic-ai/sdk'
import { revisionSheetController } from '@/src/adapters/api/revision-sheet-controller'
import { gloseRepository } from '@/src/composition/container'
import { generateRevisionSheet } from '@/src/core/usecases/gloses/generate-revision-sheet'
import { assistantUnavailable } from '@/src/core/domain/question/question-errors'
import { err } from '@/src/core/shared/result'
import { claudeRevisionSheetWriter } from '@/src/infrastructure/claude/claude-revision-sheet-writer'
import { failureReasonOf } from '@/src/infrastructure/claude/claude-failure'

type RevisionSheetDeps = { generateRevisionSheet: ReturnType<typeof generateRevisionSheet> }

let revisionSheetDeps: RevisionSheetDeps | undefined

const buildRevisionSheetDeps = (): RevisionSheetDeps => ({
    generateRevisionSheet: generateRevisionSheet({
        gloseRepository,
        revisionSheetWriter: claudeRevisionSheetWriter({ anthropic: new Anthropic() })
    })
})

export const createRevisionSheetDeps = (): RevisionSheetDeps => {
    revisionSheetDeps ??= buildRevisionSheetDeps()
    return revisionSheetDeps
}

export const revisionSheetContainer = {
    revisionSheetController: revisionSheetController({
        generateRevisionSheet: async (request) => {
            let deps: RevisionSheetDeps
            try {
                deps = createRevisionSheetDeps()
            } catch (error) {
                return err(assistantUnavailable(failureReasonOf(error)))
            }
            return deps.generateRevisionSheet(request)
        }
    })
}
