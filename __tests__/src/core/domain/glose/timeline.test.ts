import { describe, expect, it } from 'vitest'
import { layoutTimeline, toTimeline } from '@/src/core/domain/glose/timeline'

const glose = (title: string, introductionYear: number | null) => ({ title, introductionYear })

const dated = (title: string, introductionYear: number) => ({ title, introductionYear })

const thirtyPixelsAYear = { pxPerYear: 30, charWidth: 6.9, wideCharWidth: 9.8, labelPadding: 30, gap: 10 }

const tenPixelsAChar = { pxPerYear: 30, charWidth: 10, wideCharWidth: 10, labelPadding: 0, gap: 0 }

const twentyPixelsACapital = { ...tenPixelsAChar, wideCharWidth: 20 }

describe('layoutTimeline', () => {
    it('should place each glose from the start of the decade of the oldest one', () => {
        const { items } = layoutTimeline([dated('Turing machine', 1936), dated('Turing test', 1950)], thirtyPixelsAYear)

        expect(items.map(({ left }) => left)).toEqual([180, 600])
    })

    it('should graduate every decade up to the one after the most recent glose', () => {
        const { decades } = layoutTimeline([dated('Turing machine', 1936), dated('TCR', 2021)], thirtyPixelsAYear)

        expect(decades).toEqual([
            { year: 1930, left: 0 },
            { year: 1940, left: 300 },
            { year: 1950, left: 600 },
            { year: 1960, left: 900 },
            { year: 1970, left: 1200 },
            { year: 1980, left: 1500 },
            { year: 1990, left: 1800 },
            { year: 2000, left: 2100 },
            { year: 2010, left: 2400 },
            { year: 2020, left: 2700 },
            { year: 2030, left: 3000 }
        ])
    })

    it('should be as wide as its decades when the labels fit in', () => {
        expect(layoutTimeline([dated('A', 1936), dated('B', 2021)], thirtyPixelsAYear).width).toBe(3000)
    })

    it('should widen up to the end of a label that passes the last decade', () => {
        const { width } = layoutTimeline([dated('a long title', 2025)], tenPixelsAChar)

        expect(width).toBe(150 + '2025 a long title'.length * 10)
    })

    it('should put a label on the next lane when it would overlap the one before', () => {
        const { items, lanes } = layoutTimeline([dated('ab', 1930), dated('cd', 1932)], tenPixelsAChar)

        expect(items.map(({ lane }) => lane)).toEqual([0, 1])
        expect(lanes).toBe(2)
    })

    it('should put a label back on the first lane once it is free', () => {
        const { items, lanes } = layoutTimeline(
            [dated('ab', 1930), dated('cd', 1932), dated('ef', 1933)],
            tenPixelsAChar
        )

        expect(items.map(({ lane }) => lane)).toEqual([0, 1, 0])
        expect(lanes).toBe(2)
    })

    it('should count the capitals of a title as wider than its other characters', () => {
        const lowerCase = layoutTimeline([dated('ab', 1930), dated('cd', 1932)], twentyPixelsACapital)
        const upperCase = layoutTimeline([dated('AB', 1930), dated('cd', 1932)], twentyPixelsACapital)

        expect(lowerCase.items.map(({ lane }) => lane)).toEqual([0, 1])
        expect(upperCase.items.map(({ lane }) => lane)).toEqual([0, 1])
        expect(layoutTimeline([dated('AB', 1930), dated('cd', 1933)], twentyPixelsACapital).lanes).toBe(1)
        expect(layoutTimeline([dated('AB', 1930), dated('cd', 1932.5)], twentyPixelsACapital).lanes).toBe(2)
        expect(layoutTimeline([dated('ab', 1930), dated('cd', 1932.5)], twentyPixelsACapital).lanes).toBe(1)
    })

    it('should count a character outside the basic plane, such as an emoji, once', () => {
        const { width } = layoutTimeline([dated('🙂', 2029)], tenPixelsAChar)

        expect(width).toBe(270 + '2029 '.length * 10 + 10)
    })

    it('should keep the gap between two labels of the same lane', () => {
        const { items } = layoutTimeline([dated('ab', 1930), dated('cd', 1933)], { ...tenPixelsAChar, gap: 30 })

        expect(items.map(({ lane }) => lane)).toEqual([0, 1])
    })

    it('should keep every field of a glose', () => {
        const solid = { id: 3, title: 'SOLID', introductionYear: 2000, themes: ['DESIGN'] }

        expect(layoutTimeline([solid], thirtyPixelsAYear).items[0]).toMatchObject(solid)
    })

    it('should give an empty layout without gloses', () => {
        expect(layoutTimeline([], thirtyPixelsAYear)).toEqual({ items: [], lanes: 0, width: 0, decades: [] })
    })
})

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
