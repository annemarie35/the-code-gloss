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
            'src/core/usecases/gloses/add-glose.ts'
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

        it.each([
            'src/lib/service/get-gloses.ts',
            'src/infrastructure/rss/http-feed-reader.ts',
            'src/core/usecases/gloses/search-gloses.ts'
        ])('should leave the throws of %s alone, outside the migrated slice', async (filePath) => {
            expect(await restrictedSyntaxMessages(throwingCode, filePath)).toEqual([])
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
            '@/src/lib/filter-by-themes',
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

        it.each([
            ['src/core/usecases/gloses/search-gloses.ts', '@/src/lib/filter-by-themes'],
            ['src/core/domain/usecases/add-person.ts', '@/infra/repositories/person_repository.ts'],
            ['src/core/domain/usecases/delete-person.ts', '@/infra/repositories/person_repository.ts']
        ])(
            'should accept in %s its tolerated import only, a known exception named in ARCHITECTURE.md',
            async (filePath, source) => {
                const code = `import { something } from '${source}'\nexport const value = something\n`

                expect(await restrictedImportMessages(code, filePath)).toEqual([])
            }
        )

        it.each([
            ['src/core/usecases/gloses/search-gloses.ts', 'pg'],
            ['src/core/usecases/gloses/search-gloses.ts', '@/infra/database/connectionPool'],
            ['src/core/usecases/gloses/search-gloses.ts', '@/src/lib/rate-limiter'],
            ['src/core/domain/usecases/add-person.ts', '@/infra/database/connectionPool'],
            ['src/core/domain/usecases/add-person.ts', '@/src/lib/filter-by-themes'],
            ['src/core/domain/usecases/delete-person.ts', 'next/server']
        ])('should still refuse in %s any other outer import, such as %s', async (filePath, source) => {
            const code = `import { something } from '${source}'\nexport const value = something\n`

            const messages = await restrictedImportMessages(code, filePath)

            expect(messages).toHaveLength(1)
            expect(messages[0]).toContain('Dependency rule')
        })

        describe('imports that do not go through the @/ alias', () => {
            // Any rule may report them: no-restricted-imports does not see dynamic imports
            const dependencyRuleMessages = async (code: string, filePath: string) => {
                const [result] = await eslint.lintText(code, { filePath })
                return result.messages.map((m) => m.message).filter((message) => message.includes('Dependency rule'))
            }

            it.each([
                '../../../lib/filter-by-themes',
                '../../../infrastructure/postgres/pg-glose-repository',
                '../../../../infra/database/connectionPool',
                './../../../lib/filter-by-themes'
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
                '@/src/lib/filter-by-themes',
                '@/infra/database/connectionPool',
                'pg',
                './../../../lib/filter-by-themes'
            ])('should refuse a dynamic import of %s from the core', async (source) => {
                const code = `export const load = () => import('${source}')\n`

                const messages = await dependencyRuleMessages(code, 'src/core/usecases/gloses/new-use-case.ts')

                expect(messages).toHaveLength(1)
            })

            it.each([
                ['a template literal', 'import(`@/src/lib/filter-by-themes`)'],
                ['a variable', 'import(source)']
            ])(
                'should refuse a dynamic import of %s from the core, whose source ESLint cannot read',
                async (_, call) => {
                    const code = `const source = '@/src/lib/filter-by-themes'\nexport const load = () => ${call}\n`

                    const messages = await dependencyRuleMessages(code, 'src/core/usecases/gloses/new-use-case.ts')

                    expect(messages).toHaveLength(1)
                }
            )

            it('should refuse a dynamic import with a template literal in a file with a tolerated import', async () => {
                const code = 'export const load = () => import(`@/src/lib/filter-by-themes`)\n'

                const messages = await dependencyRuleMessages(code, 'src/core/usecases/gloses/search-gloses.ts')

                expect(messages).toHaveLength(1)
            })
        })

        it('should not apply outside the core', async () => {
            const code = `import { query } from '@/infra/database/connectionPool'\nexport const value = query\n`

            expect(await restrictedImportMessages(code, 'src/composition/container.ts')).toEqual([])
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
