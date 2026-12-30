import { GloseComplete } from '@/src/core/domain/models/Glose'
import { Theme } from '@/src/core/domain/theme/Theme'

export type GloseDto = {
    id: number
    title: string
    description: string
    tags: string
    themes: Theme[]
    createdAt: string
    introductionYear: number | null
}

export const toGloseDto = (glose: GloseComplete): GloseDto => ({
    id: glose.id,
    title: glose.title,
    description: glose.description,
    tags: glose.tags,
    themes: glose.themes,
    createdAt: glose.created_at,
    introductionYear: glose.introduction_year
})
