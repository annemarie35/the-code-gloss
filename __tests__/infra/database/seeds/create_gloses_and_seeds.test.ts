import { describe, it, expect, vi, afterEach, beforeEach, Mock, MockedObject } from 'vitest'

import { createAndSeedDatabase } from '@/infra/database/seeds/create_gloses_and_seeds.ts'
import { query } from '@/infra/database/connectionPool.ts'
import { importJsonFile } from '@/infra/import_json_file.ts'
import INSERT_GLOSE, {
    INSERT_PERSON,
    INSERT_QUOTE,
    SEED_BOOK,
    SEED_FEED_SUBSCRIPTION,
    SEED_FOOD
} from '@/infra/database/sql_queries.ts'

vi.mock('pg')

describe('CreateAndSeedDatabase', () => {
    describe('Main function', () => {
        let importingFileFunctionMock: MockedObject<typeof importJsonFile>
        let queryMock: Mock<typeof query>
        let closePoolMock: Mock<() => Promise<void>>

        beforeEach(() => {
            const seeds = {
                gloses: [
                    {
                        description: 'Invented by Alistair Cockburn in 2005',
                        tags: 'Craft',
                        title: 'Hexagonale architecture',
                        themes: ['CRAFT'],
                        introduction_year: 2005
                    },
                    {
                        description: 'Invented by Eric Evans in 2003',
                        tags: 'Architecture',
                        title: 'DDD'
                    }
                ],
                people: [
                    {
                        first_name: 'Alistair',
                        last_name: 'Cockburn',
                        nickname: null,
                        blog_url: 'https://alistair.cockburn.us',
                        linkedin_url: null,
                        biography: 'Inventor of the hexagonal architecture',
                        year_of_birth: 1953,
                        tags: 'Craft, Architecture',
                        themes: ['ARCHITECTURE', 'AGILE']
                    }
                ],
                feeds: [{ url: 'https://martinfowler.com/feed.atom' }],
                quotes: [
                    {
                        text: ' Once you eliminate your number one problem, number two gets a promotion. ',
                        author: 'Gerald M. Weinberg',
                        source: 'The Secrets of Consulting',
                        year: 1985,
                        tags: ' Consulting, Problem solving ',
                        themes: ['SOFTWARE_ENGINEERING', 'SOFTWARE_ENGINEERING']
                    }
                ],
                food: [
                    {
                        title: ' Out of the Tar Pit ',
                        url: 'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
                        description: 'Essay on the sources of complexity in software',
                        author: 'Ben Moseley and Peter Marks',
                        media_type: 'ARTICLE',
                        tags: ' Complexity, Functional programming ',
                        themes: ['DESIGN', 'DESIGN']
                    },
                    { title: 'Is TDD dead?', url: 'https://martinfowler.com/articles/is-tdd-dead/' }
                ],
                books: [
                    {
                        isbn: '978-1-7321022-1-7',
                        title: ' A Philosophy of Software Design ',
                        authors: 'John Ousterhout',
                        publisher: 'Yaknyam Press',
                        published_year: 2021,
                        page_count: 184,
                        note: 'Complexity and how to reduce it',
                        tags: ' Complexity, Deep modules ',
                        themes: ['DESIGN', 'DESIGN']
                    }
                ]
            }
            importingFileFunctionMock = vi.fn().mockReturnValue(seeds)
            queryMock = vi.fn().mockResolvedValue({ rowCount: 1 })
            closePoolMock = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
        })

        afterEach(() => {
            vi.resetAllMocks()
        })

        it('should import file', async () => {
            await createAndSeedDatabase({
                dataFilePath: 'path-to/file-to-import',
                importingFileFunction: importingFileFunctionMock,
                poolDb: queryMock,
                closePool: closePoolMock
            })
            expect(importingFileFunctionMock).toHaveBeenCalledWith('path-to/file-to-import')
        })

        it('should log if something went wrong while importing file', async () => {
            vi.spyOn(console, 'error').mockImplementation(() => {})

            const fn = vi.fn().mockImplementationOnce(() => {
                throw new Error('some error')
            })
            await expect(
                createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: fn,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })
            ).rejects.toThrow('some error')
            expect(console.error).toHaveBeenCalledTimes(1)
            expect(console.error).toHaveBeenNthCalledWith(1, ' ❌ Error while importing file: some error')
        })

        it('should log and rethrow if an insertion fails', async () => {
            vi.spyOn(console, 'error').mockImplementation(() => {})
            const failingQueryMock = vi.fn().mockRejectedValue(new Error('insert failed'))

            await expect(
                createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: failingQueryMock,
                    closePool: closePoolMock
                })
            ).rejects.toThrow('insert failed')
            expect(console.error).toHaveBeenCalledWith(' ❌ Error while importing file: insert failed')
        })

        describe('Close connection pool', () => {
            it('should close the pool once after all insertions', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(closePoolMock).toHaveBeenCalledTimes(1)
                expect(closePoolMock.mock.invocationCallOrder[0]).toBeGreaterThan(
                    Math.max(...queryMock.mock.invocationCallOrder)
                )
            })

            it('should close the pool even if an insertion fails', async () => {
                vi.spyOn(console, 'error').mockImplementation(() => {})
                const failingQueryMock = vi.fn().mockRejectedValue(new Error('insert failed'))

                await expect(
                    createAndSeedDatabase({
                        dataFilePath: 'path-to/file-to-import',
                        importingFileFunction: importingFileFunctionMock,
                        poolDb: failingQueryMock,
                        closePool: closePoolMock
                    })
                ).rejects.toThrow('insert failed')
                expect(closePoolMock).toHaveBeenCalledTimes(1)
            })

            it('should close the pool even if the file import fails', async () => {
                vi.spyOn(console, 'error').mockImplementation(() => {})
                const failingImport = vi.fn().mockImplementation(() => {
                    throw new Error('some error')
                })

                await expect(
                    createAndSeedDatabase({
                        dataFilePath: 'path-to/file-to-import',
                        importingFileFunction: failingImport,
                        poolDb: queryMock,
                        closePool: closePoolMock
                    })
                ).rejects.toThrow('some error')
                expect(closePoolMock).toHaveBeenCalledTimes(1)
            })
        })

        describe('Insert entries', () => {
            it('should insert gloses, people, feeds, quotes, food links and books in database', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenCalledTimes(8)
            })

            it('should insert each glose with its properties', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenNthCalledWith(1, INSERT_GLOSE('public'), [
                    'Invented by Alistair Cockburn in 2005',
                    'Hexagonale architecture',
                    'Craft',
                    expect.any(String),
                    ['CRAFT'],
                    2005
                ])
                expect(queryMock).toHaveBeenNthCalledWith(2, INSERT_GLOSE('public'), [
                    'Invented by Eric Evans in 2003',
                    'DDD',
                    'Architecture',
                    expect.any(String),
                    undefined,
                    null
                ])
            })

            it('should insert each person with INSERT_PERSON and its properties', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenNthCalledWith(3, INSERT_PERSON('public'), [
                    'Alistair',
                    'Cockburn',
                    null,
                    'https://alistair.cockburn.us',
                    null,
                    'Inventor of the hexagonal architecture',
                    1953,
                    'Craft, Architecture',
                    ['ARCHITECTURE', 'AGILE'],
                    expect.any(String)
                ])
            })

            // Re-running the seed must not fail on the unique url: the query skips a feed already subscribed
            it('should insert each feed with SEED_FEED_SUBSCRIPTION, its url and a creation date', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenNthCalledWith(4, SEED_FEED_SUBSCRIPTION('public'), [
                    'https://martinfowler.com/feed.atom',
                    expect.any(String)
                ])
            })

            it('should fail on an invalid feed url, naming the url, before inserting it', async () => {
                vi.spyOn(console, 'error').mockImplementation(() => {})
                const invalidFeedMock = vi.fn().mockReturnValue({
                    gloses: [],
                    people: [],
                    feeds: [{ url: 'ftp://example.com/feed.xml' }],
                    quotes: [],
                    food: [],
                    books: []
                })

                await expect(
                    createAndSeedDatabase({
                        dataFilePath: 'path-to/file-to-import',
                        importingFileFunction: invalidFeedMock,
                        poolDb: queryMock,
                        closePool: closePoolMock
                    })
                ).rejects.toThrow(
                    'Flux de seed invalide (ftp://example.com/feed.xml) : Seules les URLs http et https sont acceptées'
                )
                expect(queryMock).not.toHaveBeenCalled()
                expect(closePoolMock).toHaveBeenCalledTimes(1)
            })

            it('should insert each quote with INSERT_QUOTE, as the domain creates it', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenNthCalledWith(5, INSERT_QUOTE('public'), [
                    'Once you eliminate your number one problem, number two gets a promotion.',
                    'Gerald M. Weinberg',
                    'The Secrets of Consulting',
                    1985,
                    'Consulting, Problem solving',
                    ['SOFTWARE_ENGINEERING'],
                    expect.any(String)
                ])
            })

            it('should insert each food link with SEED_FOOD, as the domain creates it', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenNthCalledWith(6, SEED_FOOD('public'), [
                    'Out of the Tar Pit',
                    'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
                    'Essay on the sources of complexity in software',
                    'Ben Moseley and Peter Marks',
                    'ARTICLE',
                    'Complexity, Functional programming',
                    ['DESIGN'],
                    expect.any(String)
                ])
            })

            it('should give a food link without media type the article type, and null fields', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenNthCalledWith(7, SEED_FOOD('public'), [
                    'Is TDD dead?',
                    'https://martinfowler.com/articles/is-tdd-dead/',
                    null,
                    null,
                    'ARTICLE',
                    null,
                    [],
                    expect.any(String)
                ])
            })

            it('should fail on an invalid food link, naming its title, before inserting it', async () => {
                vi.spyOn(console, 'error').mockImplementation(() => {})
                const invalidFoodMock = vi.fn().mockReturnValue({
                    gloses: [],
                    people: [],
                    feeds: [],
                    quotes: [],
                    food: [{ title: 'Out of the Tar Pit', url: 'ftp://example.com/paper.pdf' }],
                    books: []
                })

                await expect(
                    createAndSeedDatabase({
                        dataFilePath: 'path-to/file-to-import',
                        importingFileFunction: invalidFoodMock,
                        poolDb: queryMock,
                        closePool: closePoolMock
                    })
                ).rejects.toThrow(
                    'Lien Food de seed invalide (Out of the Tar Pit) : Le lien doit commencer par http:// ou https://'
                )
                expect(queryMock).not.toHaveBeenCalled()
                expect(closePoolMock).toHaveBeenCalledTimes(1)
            })

            it('should insert each book with SEED_BOOK, as the domain creates it, its ISBN as an ISBN-13', async () => {
                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: importingFileFunctionMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenNthCalledWith(8, SEED_BOOK('public'), [
                    '9781732102217',
                    'A Philosophy of Software Design',
                    null,
                    'John Ousterhout',
                    'Yaknyam Press',
                    2021,
                    184,
                    'Complexity and how to reduce it',
                    'Complexity, Deep modules',
                    ['DESIGN'],
                    expect.any(String)
                ])
            })

            it('should fail on an invalid book, naming its title, before inserting it', async () => {
                vi.spyOn(console, 'error').mockImplementation(() => {})
                const invalidBookMock = vi.fn().mockReturnValue({
                    gloses: [],
                    people: [],
                    feeds: [],
                    quotes: [],
                    food: [],
                    books: [{ isbn: '9781732102218', title: 'A Philosophy of Software Design' }]
                })

                await expect(
                    createAndSeedDatabase({
                        dataFilePath: 'path-to/file-to-import',
                        importingFileFunction: invalidBookMock,
                        poolDb: queryMock,
                        closePool: closePoolMock
                    })
                ).rejects.toThrow(
                    'Livre de seed invalide (A Philosophy of Software Design) : The check digit of the ISBN is wrong'
                )
                expect(queryMock).not.toHaveBeenCalled()
                expect(closePoolMock).toHaveBeenCalledTimes(1)
            })

            it('should fail on an invalid quote, naming its author, before inserting it', async () => {
                vi.spyOn(console, 'error').mockImplementation(() => {})
                const invalidQuoteMock = vi.fn().mockReturnValue({
                    gloses: [],
                    people: [],
                    feeds: [],
                    quotes: [
                        { text: '   ', author: 'Gerald M. Weinberg', source: null, year: null, tags: null, themes: [] }
                    ],
                    food: [],
                    books: []
                })

                await expect(
                    createAndSeedDatabase({
                        dataFilePath: 'path-to/file-to-import',
                        importingFileFunction: invalidQuoteMock,
                        poolDb: queryMock,
                        closePool: closePoolMock
                    })
                ).rejects.toThrow('Citation de seed invalide (Gerald M. Weinberg) : Le texte est obligatoire')
                expect(queryMock).not.toHaveBeenCalled()
                expect(closePoolMock).toHaveBeenCalledTimes(1)
            })

            it('should only insert gloses when there is no people and no feeds', async () => {
                const glosesOnlyMock = vi.fn().mockReturnValue({
                    gloses: [{ description: 'Invented by Eric Evans in 2003', tags: 'DDD', title: 'DDD', themes: [] }],
                    people: [],
                    feeds: [],
                    quotes: [],
                    food: [],
                    books: []
                })

                await createAndSeedDatabase({
                    dataFilePath: 'path-to/file-to-import',
                    importingFileFunction: glosesOnlyMock,
                    poolDb: queryMock,
                    closePool: closePoolMock
                })

                expect(queryMock).toHaveBeenCalledTimes(1)
                expect(queryMock).toHaveBeenCalledWith(INSERT_GLOSE('public'), expect.any(Array))
            })
            // TODO theme is mandatory ?
        })
    })
})
