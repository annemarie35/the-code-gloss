import { GloseComplete, Theme } from '@/src/core/domain/models/Glose'
import { GloseReader } from '@/src/core/ports/glose-reader'
import { filterByThemes } from '@/src/lib/filter-by-themes'

type Deps = { gloseReader: GloseReader }

export type GloseSearch = { query?: string; themes?: Theme[] }

const matchesQuery = (glose: GloseComplete, query: string): boolean =>
    [glose.title, glose.description, glose.tags].some((field) => field.toLowerCase().includes(query))

export const searchGloses =
    ({ gloseReader }: Deps) =>
    async ({ query = '', themes = [] }: GloseSearch): Promise<GloseComplete[]> => {
        const normalizedQuery = query.trim().toLowerCase()
        const gloses = filterByThemes(await gloseReader.findAll(), themes)
        return normalizedQuery ? gloses.filter((glose) => matchesQuery(glose, normalizedQuery)) : gloses
    }
