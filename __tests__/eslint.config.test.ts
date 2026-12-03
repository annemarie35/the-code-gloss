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
            'src/core/domain/question/question-errors.ts'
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

    describe('ignored files', () => {
        it('should not lint the generated coverage report', async () => {
            expect(await eslint.isPathIgnored('coverage/block-navigation.js')).toBe(true)
        })

        it('should still lint the source files', async () => {
            expect(await eslint.isPathIgnored('src/pages/index.tsx')).toBe(false)
        })
    })
})
