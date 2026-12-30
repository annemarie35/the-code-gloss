import { TagCloud } from '@/src/core/domain/tag/TagCloud'
import { Theme } from '@/src/core/domain/theme/Theme'

type UsageDto = {
    total: number
    gloses: number
    people: number
    quotes: number
}

export type TagUsageDto = UsageDto & { name: string }

export type ThemeUsageDto = UsageDto & { theme: Theme }

export type TagCloudDto = {
    tags: TagUsageDto[]
    themes: ThemeUsageDto[]
}

export const toTagCloudDto = (cloud: TagCloud): TagCloudDto => ({
    tags: cloud.tags.map(({ name, total, gloses, people, quotes }) => ({ name, total, gloses, people, quotes })),
    themes: cloud.themes.map(({ theme, total, gloses, people, quotes }) => ({ theme, total, gloses, people, quotes }))
})
