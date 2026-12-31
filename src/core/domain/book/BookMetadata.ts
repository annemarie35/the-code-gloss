export type BookMetadata = {
    isbn: string
    title: string
    subtitle: string | null
    authors: string | null
    publisher: string | null
    publishedYear: number | null
    pageCount: number | null
    coverUrl: string | null
}
