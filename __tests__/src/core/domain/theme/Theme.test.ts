import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { THEMES, isTheme, themeLabel } from '@/src/core/domain/theme/Theme'

describe('themeLabel', () => {
    it('should display a single-word theme as is', () => {
        expect(themeLabel('CRAFT')).toBe('CRAFT')
    })

    it('should display underscores as spaces', () => {
        expect(themeLabel('SOFTWARE_ENGINEERING')).toBe('SOFTWARE ENGINEERING')
    })
})

describe('THEMES values', () => {
    it('should not contain spaces, so they can be stored and matched as identifiers', () => {
        THEMES.forEach((theme) => expect(theme).not.toMatch(/\s/))
    })
})

describe('isTheme', () => {
    it('should accept a known theme', () => {
        expect(isTheme('TEST')).toBe(true)
    })

    it.each([['test'], ['FOO'], [42], [null]])('should reject %s', (value) => {
        expect(isTheme(value)).toBe(false)
    })
})

describe('THEMES', () => {
    it.each([
        'gloses_themes_check',
        'quotes_themes_check',
        'food_themes_check',
        'people_themes_check',
        'books_themes_check'
    ])('should match the themes allowed by the %s constraint', (constraintName) => {
        const sql = readFileSync(resolve('infra/database/scripts/migrations.sql'), 'utf-8')
        const constraint = sql.match(new RegExp(`ADD CONSTRAINT ${constraintName}[\\s\\S]*?ARRAY\\s*\\[([^\\]]*)\\]`))

        expect(constraint).not.toBeNull()
        const allowedThemes = constraint![1].split(',').map((theme) =>
            theme
                .replace(/::text/g, '')
                .replace(/'/g, '')
                .trim()
        )
        expect([...allowedThemes].sort()).toEqual([...THEMES].sort())
    })

    it('should cover every theme of the gloses, the people, the quotes, the food links and the books of seeds.json', () => {
        const seeds = JSON.parse(readFileSync(resolve('infra/database/seeds/seeds.json'), 'utf-8'))
        const seededThemes: string[] = [
            ...seeds.gloses,
            ...seeds.people,
            ...seeds.quotes,
            ...seeds.food,
            ...seeds.books
        ].flatMap((seed: { themes?: string[] }) => seed.themes ?? [])

        seededThemes.forEach((theme) => expect(THEMES).toContain(theme))
    })
})
