import { describe, expect, it } from 'vitest'
import { askGloses } from '@/src/core/usecases/gloses/ask-gloses'
import { assistantUnavailable, questionInvalid } from '@/src/core/domain/question/question-errors'
import { err, ok } from '@/src/core/shared/result'
import { fakeGlossaryAssistant } from '@/__tests__/fakes/fake-glossary-assistant'

const ANSWER = 'Your gloses quote "Strangler fig": replace the legacy code piece by piece.'

describe('askGloses', () => {
    it('should give the answer of the assistant to a trimmed question', async () => {
        const glossaryAssistant = fakeGlossaryAssistant(ANSWER)

        const answer = await askGloses({ glossaryAssistant })('  What about legacy code?  ')

        expect(answer).toEqual(ok(ANSWER))
        expect(glossaryAssistant.askedQuestions).toEqual(['What about legacy code?'])
    })

    it.each(['', '   '])('should refuse an empty question %j without asking the assistant', async (question) => {
        const glossaryAssistant = fakeGlossaryAssistant(ANSWER)

        expect(await askGloses({ glossaryAssistant })(question)).toEqual(
            err(questionInvalid('La question est obligatoire'))
        )
        expect(glossaryAssistant.askedQuestions).toEqual([])
    })

    it('should refuse a question longer than 500 characters without asking the assistant', async () => {
        const glossaryAssistant = fakeGlossaryAssistant(ANSWER)

        expect(await askGloses({ glossaryAssistant })('a'.repeat(501))).toEqual(
            err(questionInvalid('La question ne doit pas dépasser 500 caractères'))
        )
        expect(glossaryAssistant.askedQuestions).toEqual([])
    })

    it('should accept a question of exactly 500 characters, spaces around it excluded', async () => {
        const glossaryAssistant = fakeGlossaryAssistant(ANSWER)

        expect(await askGloses({ glossaryAssistant })(` ${'a'.repeat(500)} `)).toEqual(ok(ANSWER))
    })

    it('should pass on the error of an assistant that cannot answer', async () => {
        const unavailable = assistantUnavailable('529 overloaded_error')

        expect(await askGloses({ glossaryAssistant: fakeGlossaryAssistant(unavailable) })('What about TDD?')).toEqual(
            err(unavailable)
        )
    })
})
