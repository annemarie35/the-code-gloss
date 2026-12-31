import { Theme } from '@/src/core/domain/theme/Theme'

export type BookFields = {
    isbn: string
    title: string
    subtitle: string | null
    authors: string | null
    publisher: string | null
    publishedYear: number | null
    pageCount: number | null
    note: string | null
    tags: string | null
    themes: Theme[]
}

export type Book = BookFields & {
    id: number
    hasCover: boolean
    createdAt: Date
    updatedAt: Date
}
