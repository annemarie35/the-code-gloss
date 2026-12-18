type Datable = { title: string; introductionYear: number | null }

type Dated<T extends Datable> = T & { introductionYear: number }

export type Timeline<T extends Datable> = { dated: Dated<T>[]; undated: T[] }

const isDated = <T extends Datable>(glose: T): glose is Dated<T> => glose.introductionYear !== null

const byTitle = (a: Datable, b: Datable) => a.title.localeCompare(b.title)

export const toTimeline = <T extends Datable>(gloses: T[]): Timeline<T> => ({
    dated: gloses.filter(isDated).sort((a, b) => a.introductionYear - b.introductionYear || byTitle(a, b)),
    undated: gloses.filter((glose) => !isDated(glose)).sort(byTitle)
})
