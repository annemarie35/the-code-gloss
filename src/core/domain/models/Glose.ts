import { Theme } from '@/src/core/domain/theme/Theme'

export type GloseComplete = {
    id: number
    title: string
    description: string
    created_at: string
    tags: string
    themes: Theme[]
    introduction_year: number | null
}
