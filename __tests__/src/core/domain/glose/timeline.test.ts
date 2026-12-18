import { describe, expect, it } from 'vitest'
import { toTimeline } from '@/src/core/domain/glose/timeline'

const glose = (title: string, introductionYear: number | null) => ({ title, introductionYear })

describe('toTimeline', () => {
    it('should order the dated gloses from the oldest to the most recent', () => {
        const { dated } = toTimeline([glose('DDD', 2003), glose('Turing machine', 1936), glose('Refactoring', 1992)])

        expect(dated.map(({ title }) => title)).toEqual(['Turing machine', 'Refactoring', 'DDD'])
    })

    it('should order the gloses of the same year by title', () => {
        const { dated } = toTimeline([glose('Ubiquitous language', 2003), glose('Anti-corruption layer', 2003)])

        expect(dated.map(({ title }) => title)).toEqual(['Anti-corruption layer', 'Ubiquitous language'])
    })

    it('should set apart the gloses without a year, ordered by title', () => {
        const { dated, undated } = toTimeline([glose('YAGNI', null), glose('SOLID', 2000), glose('KISS', null)])

        expect(dated.map(({ title }) => title)).toEqual(['SOLID'])
        expect(undated.map(({ title }) => title)).toEqual(['KISS', 'YAGNI'])
    })

    it('should keep every field of a glose', () => {
        const solid = { id: 3, title: 'SOLID', introductionYear: 2000, themes: ['DESIGN'] }

        expect(toTimeline([solid]).dated).toEqual([solid])
    })

    it('should give an empty timeline without gloses', () => {
        expect(toTimeline([])).toEqual({ dated: [], undated: [] })
    })

    it('should give no dated glose when none has a year', () => {
        expect(toTimeline([glose('KISS', null)]).dated).toEqual([])
    })

    it('should not change the list it is given', () => {
        const gloses = [glose('DDD', 2003), glose('Turing machine', 1936)]

        toTimeline(gloses)

        expect(gloses.map(({ title }) => title)).toEqual(['DDD', 'Turing machine'])
    })
})
