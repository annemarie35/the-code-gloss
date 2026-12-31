import path from 'path'
import fs from 'fs'
import type { GloseComplete } from '../src/core/domain/models/Glose.ts'

export const importJsonFile = (filePath: string): Seeds => {
    const dataFilePath = path.resolve(process.cwd(), filePath)

    console.log(`Search for the data file at: ${dataFilePath}`)

    if (!fs.existsSync(dataFilePath)) {
        throw new Error(`The data file does not exist at the location: ${dataFilePath}`)
    }

    const dataEntries = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'))

    if (!isSeeds(dataEntries)) {
        throw new Error(
            'The JSON file must contain an object with "gloses", "people", "feeds", "quotes", "food" and "books" arrays'
        )
    }

    console.log(
        `File with ${dataEntries.gloses.length} gloses, ${dataEntries.people.length} people, ${dataEntries.feeds.length} feeds, ${dataEntries.quotes.length} quotes, ${dataEntries.food.length} food links and ${dataEntries.books.length} books successfully imported!`
    )
    return dataEntries
}

const isSeeds = (data: unknown): data is Seeds =>
    typeof data === 'object' &&
    data !== null &&
    !Array.isArray(data) &&
    Array.isArray((data as Seeds).gloses) &&
    Array.isArray((data as Seeds).people) &&
    Array.isArray((data as Seeds).feeds) &&
    Array.isArray((data as Seeds).quotes) &&
    Array.isArray((data as Seeds).food) &&
    Array.isArray((data as Seeds).books)

export type GloseSeed = Omit<GloseComplete, 'id' | 'created_at'>
export type PersonSeed = {
    first_name: string
    last_name: string | null
    nickname: string | null
    blog_url: string | null
    linkedin_url: string | null
    biography: string | null
    year_of_birth: number | null
    tags: string | null
    themes: string[]
}
export type FeedSeed = { url: string }
export type QuoteSeed = {
    text: string
    author: string
    source: string | null
    year: number | null
    tags: string | null
    themes: string[]
}
export type FoodSeed = {
    title: string
    url: string
    description?: string | null
    author?: string | null
    media_type?: string | null
    tags?: string | null
    themes?: string[]
}
export type BookSeed = {
    isbn: string
    title: string
    subtitle?: string | null
    authors?: string | null
    publisher?: string | null
    published_year?: number | null
    page_count?: number | null
    note?: string | null
    tags?: string | null
    themes?: string[]
}
export type Seeds = {
    gloses: GloseSeed[]
    people: PersonSeed[]
    feeds: FeedSeed[]
    quotes: QuoteSeed[]
    food: FoodSeed[]
    books: BookSeed[]
}
