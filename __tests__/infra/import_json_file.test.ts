import { describe, it, expect, beforeEach, afterEach, vi, MockedObject } from 'vitest'
import fs from 'fs'
import path from 'path'
import { importJsonFile } from '@/infra/import_json_file'

vi.mock('fs', () => ({
    default: {
        existsSync: vi.fn(),
        readFileSync: vi.fn()
    },
    existsSync: vi.fn(),
    readFileSync: vi.fn()
}))
vi.mock('path', () => ({
    default: {
        resolve: vi.fn()
    },
    resolve: vi.fn()
}))

describe('importFile with data to seed db with', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.spyOn(process, 'cwd').mockReturnValue('/fake/cwd')
        vi.spyOn(console, 'log').mockImplementation(() => {})
        vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    const mockedPath = path as MockedObject<typeof path>
    const mockedFs = fs as MockedObject<typeof fs>

    it('read and return json file properly', () => {
        const testData = {
            gloses: [
                { title: 'DDD', description: 'Invented by Eric Evans in 2003', tags: 'Architecture', themes: ['DDD'] },
                { title: 'SOLID', description: 'Robert C. Martin', tags: 'Design', themes: ['DESIGN'] }
            ],
            people: [{ first_name: 'Eric', last_name: 'Evans' }],
            feeds: [{ url: 'https://martinfowler.com/feed.atom' }],
            quotes: [{ text: 'Talk is cheap. Show me the code.', author: 'Linus Torvalds', source: null, year: null }],
            food: [{ title: 'Out of the Tar Pit', url: 'https://curtclifton.net/papers/MoseleyMarks06a.pdf' }],
            books: [{ isbn: '9781732102217', title: 'A Philosophy of Software Design' }]
        }
        mockedPath.resolve.mockReturnValue('/fake/path/data.json')
        mockedFs.existsSync.mockReturnValue(true)
        mockedFs.readFileSync.mockReturnValue(JSON.stringify(testData))

        const result = importJsonFile('data.json')

        expect(path.resolve).toHaveBeenCalledWith('/fake/cwd', 'data.json')
        expect(fs.existsSync).toHaveBeenCalledWith('/fake/path/data.json')
        expect(fs.readFileSync).toHaveBeenCalledWith('/fake/path/data.json', 'utf8')

        expect(result).toEqual(testData)

        expect(console.log).toHaveBeenCalledTimes(2)
        expect(console.log).toHaveBeenNthCalledWith(1, 'Search for the data file at: /fake/path/data.json')
        expect(console.log).toHaveBeenNthCalledWith(
            2,
            'File with 2 gloses, 1 people, 1 feeds, 1 quotes, 1 food links and 1 books successfully imported!'
        )
    })

    it('throws error if file with seeds is missing', () => {
        mockedPath.resolve.mockReturnValue('/fake/path/missing.json')
        mockedFs.existsSync.mockReturnValue(false)

        expect(() => importJsonFile('missing.json')).toThrow(
            'The data file does not exist at the location: /fake/path/missing.json'
        )
    })

    it.each([
        ['an array', [{ title: 'DDD' }]],
        ['an object without gloses', { people: [], feeds: [], quotes: [], food: [], books: [] }],
        ['an object without people', { gloses: [], feeds: [], quotes: [], food: [], books: [] }],
        ['an object without feeds', { gloses: [], people: [], quotes: [], food: [], books: [] }],
        ['an object without quotes', { gloses: [], people: [], feeds: [], food: [], books: [] }],
        ['an object without food', { gloses: [], people: [], feeds: [], quotes: [], books: [] }],
        ['an object without books', { gloses: [], people: [], feeds: [], quotes: [], food: [] }],
        [
            'an object with gloses not being an array',
            { gloses: {}, people: [], feeds: [], quotes: [], food: [], books: [] }
        ],
        [
            'an object with people not being an array',
            { gloses: [], people: 'nope', feeds: [], quotes: [], food: [], books: [] }
        ],
        [
            'an object with feeds not being an array',
            { gloses: [], people: [], feeds: {}, quotes: [], food: [], books: [] }
        ],
        [
            'an object with quotes not being an array',
            { gloses: [], people: [], feeds: [], quotes: {}, food: [], books: [] }
        ],
        [
            'an object with food not being an array',
            { gloses: [], people: [], feeds: [], quotes: [], food: {}, books: [] }
        ],
        [
            'an object with books not being an array',
            { gloses: [], people: [], feeds: [], quotes: [], food: [], books: {} }
        ],
        ['null', null]
    ])('throws error if file data is %s', (_label, testData) => {
        mockedPath.resolve.mockReturnValue('/fake/path/invalid.json')
        mockedFs.existsSync.mockReturnValue(true)
        mockedFs.readFileSync.mockReturnValue(JSON.stringify(testData))

        expect(() => importJsonFile('invalid.json')).toThrow(
            'The JSON file must contain an object with "gloses", "people", "feeds", "quotes", "food" and "books" arrays'
        )
    })
})
