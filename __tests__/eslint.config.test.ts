// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { ESLint } from 'eslint'

const eslint = new ESLint({ cwd: process.cwd() })

const restrictedSyntaxMessages = async (code: string, filePath: string) => {
    const [result] = await eslint.lintText(code, { filePath })
    return result.messages.filter((message) => message.ruleId === 'no-restricted-syntax').map((m) => m.message)
}

const throwingCode = `export const check = (url: string): string => {
    if (!url) throw new Error('missing url')
    return url
}
`

describe('ESLint config', () => {
    describe('no throw in the slices that return errors as values (ADR 003)', () => {
        it.each([
            'src/core/usecases/feeds/read-feed.ts',
            'src/core/domain/feed/FeedSubscription.ts',
            'src/core/usecases/gloses/ask-gloses.ts',
            'src/core/domain/question/question-errors.ts',
            'src/core/domain/glose/NewGlose.ts',
            'src/core/domain/glose/glose-errors.ts',
            'src/core/usecases/gloses/add-glose.ts',
            'src/core/usecases/gloses/search-gloses.ts',
            'src/core/usecases/gloses/list-gloses.ts',
            'src/core/usecases/people/list-people.ts',
            'src/core/domain/person/Person.ts',
            'src/core/domain/quote/NewQuote.ts',
            'src/core/domain/theme/check-themes.ts',
            'src/core/domain/tag/count-labels.ts',
            'src/core/domain/tag/normalize-tags.ts',
            'src/core/usecases/tags/count-labels.ts',
            'src/core/usecases/quotes/add-quote.ts',
            'src/core/domain/food/NewFoodItem.ts',
            'src/core/usecases/food/add-food.ts',
            'src/core/domain/book/NewBook.ts',
            'src/core/usecases/books/add-book.ts',
            'src/core/domain/revision-sheet/revision-sheet-language.ts',
            'src/core/domain/api-documentation/openapi-specification.ts',
            'src/core/usecases/api-documentation/read-api-documentation.ts'
        ])('should refuse a throw in %s and point to ADR 003', async (filePath) => {
            const messages = await restrictedSyntaxMessages(throwingCode, filePath)

            expect(messages).toHaveLength(1)
            expect(messages[0]).toContain('ADR 003')
        })

        it('should accept a feed file that returns its errors as values', async () => {
            const code = `export const check = (url: string) => (url ? { ok: true, value: url } : { ok: false, error: 'missing url' })
`
            expect(await restrictedSyntaxMessages(code, 'src/core/usecases/feeds/read-feed.ts')).toEqual([])
        })

        it('should leave the throws of an adapter alone, which converts them at its boundary', async () => {
            expect(await restrictedSyntaxMessages(throwingCode, 'src/infrastructure/rss/http-feed-reader.ts')).toEqual(
                []
            )
        })
    })

    describe('the core imports nothing from the outside world (dependency rule)', () => {
        const restrictedImportMessages = async (code: string, filePath: string) => {
            const [result] = await eslint.lintText(code, { filePath })
            return result.messages.filter((message) => message.ruleId === 'no-restricted-imports').map((m) => m.message)
        }

        it.each([
            'next',
            'next/server',
            'react',
            'pg',
            '@anthropic-ai/sdk',
            '@modelcontextprotocol/server',
            '@/infra/repositories/person_repository.ts',
            '@/src/adapters/api/feeds-controller',
            '@/src/infrastructure/postgres/pg-glose-repository',
            '@/src/composition/container',
            '@/src/client/api/feeds-api',
            '@/src/components/gloss-question'
        ])('should refuse an import of %s from the core and point to the dependency rule', async (source) => {
            const code = `import { something } from '${source}'\nexport const value = something\n`

            const messages = await restrictedImportMessages(code, 'src/core/usecases/feeds/read-feed.ts')

            expect(messages).toHaveLength(1)
            expect(messages[0]).toContain('Dependency rule')
        })

        it('should accept imports from the core itself', async () => {
            const code = `import { ok } from '@/src/core/shared/result'
import { feedNotFound } from './feed-errors'
export const values = [ok, feedNotFound]
`
            expect(await restrictedImportMessages(code, 'src/core/domain/feed/FeedSubscription.ts')).toEqual([])
        })

        it('should leave no exception to the use case that had one', async () => {
            const code = `import { something } from '@/infra/repositories/person_repository.ts'\nexport const value = something\n`

            expect(await restrictedImportMessages(code, 'src/core/domain/usecases/add-person.ts')).toHaveLength(1)
        })

        describe('imports that do not go through the @/ alias', () => {
            // Any rule may report them: no-restricted-imports does not see dynamic imports
            const dependencyRuleMessages = async (code: string, filePath: string) => {
                const [result] = await eslint.lintText(code, { filePath })
                return result.messages.map((m) => m.message).filter((message) => message.includes('Dependency rule'))
            }

            it.each([
                '../../../infrastructure/postgres/pg-glose-repository',
                '../../../../infra/database/connectionPool',
                './../../../infrastructure/postgres/pg-glose-repository'
            ])('should refuse a relative import of %s that leaves the core', async (source) => {
                const code = `import { something } from '${source}'\nexport const value = something\n`

                const messages = await dependencyRuleMessages(code, 'src/core/usecases/gloses/new-use-case.ts')

                expect(messages).toHaveLength(1)
            })

            it('should accept a relative import that stays in the core', async () => {
                const code = `import { ok } from '../../shared/result'\nexport const value = ok\n`

                expect(await dependencyRuleMessages(code, 'src/core/domain/feed/FeedSubscription.ts')).toEqual([])
            })

            it.each([
                '@/infra/database/connectionPool',
                'pg',
                '../../../infrastructure/http/rate-limiter',
                './../../../infrastructure/http/rate-limiter'
            ])('should refuse a dynamic import of %s from the core', async (source) => {
                const code = `export const load = () => import('${source}')\n`

                const messages = await dependencyRuleMessages(code, 'src/core/usecases/gloses/new-use-case.ts')

                expect(messages).toHaveLength(1)
            })

            it.each([
                ['a template literal', 'import(`@/src/infrastructure/http/rate-limiter`)'],
                ['a variable', 'import(source)']
            ])(
                'should refuse a dynamic import of %s from the core, whose source ESLint cannot read',
                async (_, call) => {
                    const code = `const source = '@/src/infrastructure/http/rate-limiter'\nexport const load = () => ${call}\n`

                    const messages = await dependencyRuleMessages(code, 'src/core/usecases/gloses/new-use-case.ts')

                    expect(messages).toHaveLength(1)
                }
            )
        })

        it('should not apply outside the core', async () => {
            const code = `import { query } from '@/infra/database/connectionPool'\nexport const value = query\n`

            expect(await restrictedImportMessages(code, 'src/composition/container.ts')).toEqual([])
        })
    })

    const messagesAbout = async (rule: string, code: string, filePath: string) => {
        const [result] = await eslint.lintText(code, { filePath })
        return result.messages.map((m) => m.message).filter((message) => message.includes(rule))
    }

    const staticImport = (source: string) => `import { something } from '${source}'\nexport const value = something\n`
    const dynamicImport = (source: string) => `export const load = () => import('${source}')\n`

    describe('the core imports no Node module (dependency rule)', () => {
        const nodeModules = ['node:fs', 'fs', 'node:fs/promises', 'fs/promises', 'path', 'node:test']

        it.each(nodeModules)('should refuse an import of %s', async (source) => {
            const messages = await messagesAbout(
                'no Node module',
                staticImport(source),
                'src/core/domain/api-documentation/openapi-specification.ts'
            )

            expect(messages).toHaveLength(1)
        })

        it.each(nodeModules)('should refuse a dynamic import of %s', async (source) => {
            const messages = await messagesAbout(
                'Dependency rule',
                dynamicImport(source),
                'src/core/domain/api-documentation/openapi-specification.ts'
            )

            expect(messages).toHaveLength(1)
        })

        it('should accept a relative import that bears the name of a Node module', async () => {
            expect(
                await messagesAbout('Dependency rule', staticImport('./path'), 'src/core/domain/feed/parse-feed.ts')
            ).toEqual([])
        })

        it('should leave the driven adapters alone', async () => {
            expect(
                await messagesAbout(
                    'Dependency rule',
                    staticImport('node:fs'),
                    'src/infrastructure/open-api-file/file-openapi-specification-reader.ts'
                )
            ).toEqual([])
        })
    })

    describe('the code of the browser never imports server code (dependency rule)', () => {
        const browserFiles = [
            'src/components/api-documentation-viewer.tsx',
            'src/client/api/gloses-api.ts',
            'src/helpers/date-formatter.ts',
            'src/pages/index.tsx'
        ]
        const sources = [
            '@/src/infrastructure/http/rate-limiter',
            '../../infrastructure/http/rate-limiter',
            '@/src/composition/container',
            '../composition/container',
            '@/src/core/usecases/gloses/list-gloses',
            '../core/usecases/gloses/list-gloses',
            '@/src/core/ports/glose-repository',
            '@/src/adapters/api/feeds-controller',
            '@/src/mcp/stdio',
            '@/infra/database/connectionPool',
            '../../infra/database/connectionPool',
            'pg',
            '@anthropic-ai/sdk',
            'node:fs',
            'fs/promises'
        ]
        const cases = browserFiles.flatMap((file) => sources.map((source) => [file, source]))

        it.each(cases)('should refuse in %s an import of %s', async (file, source) => {
            expect(await messagesAbout('Dependency rule', staticImport(source), file)).toHaveLength(1)
        })

        it.each(cases)('should refuse in %s a dynamic import of %s', async (file, source) => {
            expect(await messagesAbout('Dependency rule', dynamicImport(source), file)).toHaveLength(1)
        })

        it.each(browserFiles)(
            'should accept in %s the domain, Result and the types of the presenters',
            async (file) => {
                const code = `import { THEMES } from '@/src/core/domain/theme/Theme'
import { ok } from '@/src/core/shared/result'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
export const values: [unknown, unknown, GloseDto?] = [THEMES, ok]
`
                expect(await messagesAbout('Dependency rule', code, file)).toEqual([])
            }
        )

        it.each([
            ['a template literal', 'import(`@/src/infrastructure/http/rate-limiter`)'],
            ['a variable', 'import(source)']
        ])('should refuse a dynamic import of %s, whose source ESLint cannot read', async (_, call) => {
            const code = `const source = '@/src/infrastructure/http/rate-limiter'\nexport const load = () => ${call}\n`

            for (const file of [...browserFiles, 'src/pages/api-documentation.tsx']) {
                expect(await messagesAbout('Dependency rule', code, file)).toHaveLength(1)
            }
        })

        describe('the page whose getStaticProps calls a container', () => {
            const page = 'src/pages/api-documentation.tsx'

            it('should accept its container', async () => {
                const code = staticImport('@/src/composition/api-documentation-container')

                expect(await messagesAbout('Dependency rule', code, page)).toEqual([])
            })

            it.each(sources.filter((source) => !source.includes('composition')))(
                'should refuse an import of %s',
                async (source) => {
                    expect(await messagesAbout('Dependency rule', staticImport(source), page)).toHaveLength(1)
                }
            )
        })

        it('should leave the API routes alone, which run on the server', async () => {
            const code = staticImport('@/src/infrastructure/http/rate-limiter')

            expect(await messagesAbout('Dependency rule', code, 'src/pages/api/gloses.ts')).toEqual([])
        })
    })

    describe('ignored files', () => {
        it('should not lint the generated coverage report', async () => {
            expect(await eslint.isPathIgnored('coverage/block-navigation.js')).toBe(true)
        })

        it('should still lint the source files', async () => {
            expect(await eslint.isPathIgnored('src/pages/index.tsx')).toBe(false)
        })
    })
})
