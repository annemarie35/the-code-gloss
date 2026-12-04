import { GloseComplete, Theme } from '@/src/core/domain/models/Glose'

export type GloseDto = {
    id: number
    title: string
    description: string
    tags: string
    themes: Theme[]
    createdAt: string
}

export const toGloseDto = (glose: GloseComplete): GloseDto => ({
    id: glose.id,
    title: glose.title,
    description: glose.description,
    tags: glose.tags,
    themes: glose.themes,
    createdAt: glose.created_at
})
