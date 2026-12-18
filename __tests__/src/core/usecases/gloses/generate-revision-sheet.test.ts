import { describe, expect, it } from 'vitest'
import { generateRevisionSheet } from '@/src/core/usecases/gloses/generate-revision-sheet'
import { gloseNotFound, invalidLanguage } from '@/src/core/domain/revision-sheet/revision-sheet-errors'
import { assistantUnavailable } from '@/src/core/domain/question/question-errors'
import { err, ok } from '@/src/core/shared/result'
import { aGlose, inMemoryGloseRepository } from '@/__tests__/fakes/in-memory-glose-repository'
import { fakeRevisionSheetWriter } from '@/__tests__/fakes/fake-revision-sheet-writer'

const SHEET = 'DDD en une phrase : modéliser le logiciel au plus près du métier.'
const DDD = aGlose({ id: 7, title: 'DDD', themes: ['DDD'] })

const setUp = (reply: Parameters<typeof fakeRevisionSheetWriter>[0] = SHEET) => {
    const gloseRepository = inMemoryGloseRepository([aGlose({ id: 1 }), DDD])
    const revisionSheetWriter = fakeRevisionSheetWriter(reply)
    return { revisionSheetWriter, generate: generateRevisionSheet({ gloseRepository, revisionSheetWriter }) }
}

describe('generateRevisionSheet', () => {
    it('should write the sheet of the glose with this id, in the language asked for', async () => {
        const { generate, revisionSheetWriter } = setUp()

        expect(await generate({ id: 7, language: 'en' })).toEqual(ok(SHEET))
        expect(revisionSheetWriter.requests).toEqual([{ glose: DDD, language: 'en' }])
    })

    it('should write the sheet in French when no language is asked for', async () => {
        const { generate, revisionSheetWriter } = setUp()

        await generate({ id: 7 })

        expect(revisionSheetWriter.requests).toEqual([{ glose: DDD, language: 'fr' }])
    })

    it('should refuse a language it cannot write in, without asking the writer', async () => {
        const { generate, revisionSheetWriter } = setUp()

        expect(await generate({ id: 7, language: 'de' })).toEqual(err(invalidLanguage()))
        expect(revisionSheetWriter.requests).toEqual([])
    })

    it('should tell that the glose does not exist, without asking the writer', async () => {
        const { generate, revisionSheetWriter } = setUp()

        expect(await generate({ id: 42, language: 'fr' })).toEqual(err(gloseNotFound(42)))
        expect(revisionSheetWriter.requests).toEqual([])
    })

    it('should pass on the error of a writer that cannot write the sheet', async () => {
        const unavailable = assistantUnavailable('529 overloaded_error')
        const { generate } = setUp(unavailable)

        expect(await generate({ id: 7, language: 'fr' })).toEqual(err(unavailable))
    })
})
