type Datable = { title: string; introductionYear: number | null }

type Dated<T extends Datable> = T & { introductionYear: number }

export type Timeline<T extends Datable> = { dated: Dated<T>[]; undated: T[] }

const isDated = <T extends Datable>(glose: T): glose is Dated<T> => glose.introductionYear !== null

const byTitle = (a: Datable, b: Datable) => a.title.localeCompare(b.title)

export const toTimeline = <T extends Datable>(gloses: T[]): Timeline<T> => ({
    dated: gloses.filter(isDated).sort((a, b) => a.introductionYear - b.introductionYear || byTitle(a, b)),
    undated: gloses.filter((glose) => !isDated(glose)).sort(byTitle)
})

export type TimelineScale = {
    pxPerYear: number
    charWidth: number
    wideCharWidth: number
    labelPadding: number
    gap: number
}

export const TIMELINE_SCALE: TimelineScale = {
    pxPerYear: 30,
    charWidth: 6.9,
    wideCharWidth: 9.8,
    labelPadding: 30,
    gap: 10
}

export type PlacedGlose<T extends Datable> = Dated<T> & { left: number; lane: number }

export type TimelineLayout<T extends Datable> = {
    items: PlacedGlose<T>[]
    lanes: number
    width: number
    decades: { year: number; left: number }[]
}

const decadeOf = (year: number) => Math.floor(year / 10) * 10

const isCapital = (char: string) => /\p{Lu}/u.test(char)

const labelWidth = ({ title, introductionYear }: Dated<Datable>, scale: TimelineScale) =>
    [...`${introductionYear} ${title}`].reduce(
        (width, char) => width + (isCapital(char) ? scale.wideCharWidth : scale.charWidth),
        scale.labelPadding
    )

export const layoutTimeline = <T extends Datable>(gloses: Dated<T>[], scale: TimelineScale): TimelineLayout<T> => {
    if (gloses.length === 0) return { items: [], lanes: 0, width: 0, decades: [] }

    const years = gloses.map(({ introductionYear }) => introductionYear)
    const from = decadeOf(Math.min(...years))
    const to = decadeOf(Math.max(...years)) + 10
    const laneEnds: number[] = []

    const items = gloses.map((glose) => {
        const left = (glose.introductionYear - from) * scale.pxPerYear
        const free = laneEnds.findIndex((end) => end + scale.gap <= left)
        const lane = free === -1 ? laneEnds.length : free
        laneEnds[lane] = left + labelWidth(glose, scale)
        return { ...glose, left, lane }
    })

    const decades = Array.from({ length: (to - from) / 10 + 1 }, (_, index) => ({
        year: from + index * 10,
        left: index * 10 * scale.pxPerYear
    }))

    return {
        items,
        lanes: laneEnds.length,
        width: Math.max((to - from) * scale.pxPerYear, ...laneEnds),
        decades
    }
}
