import { Theme } from '@/src/core/domain/theme/Theme'

export type Quote = {
    id: number
    text: string
    author: string
    source: string | null
    year: number | null
    tags: string | null
    themes: Theme[]
    createdAt: Date
}
