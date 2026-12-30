import { GloseComplete } from '@/src/core/domain/models/Glose'
import { Theme } from '@/src/core/domain/theme/Theme'
import { GloseRepository } from '@/src/core/ports/glose-repository'
import { filterByThemes } from '@/src/core/domain/theme/filter-by-themes'

type Deps = { gloseRepository: GloseRepository }

export type GloseSearch = { query?: string; themes?: Theme[] }

const matchesQuery = (glose: GloseComplete, query: string): boolean =>
    [glose.title, glose.description, glose.tags].some((field) => field.toLowerCase().includes(query))

export const searchGloses =
    ({ gloseRepository }: Deps) =>
    async ({ query = '', themes = [] }: GloseSearch): Promise<GloseComplete[]> => {
        const normalizedQuery = query.trim().toLowerCase()
        const gloses = filterByThemes(await gloseRepository.findAll(), themes)
        return normalizedQuery ? gloses.filter((glose) => matchesQuery(glose, normalizedQuery)) : gloses
    }
