import { describe, expect, it } from 'vitest'
import { checkThemes } from '@/src/core/domain/theme/check-themes'
import { err, ok } from '@/src/core/shared/result'

describe('checkThemes', () => {
    it('should accept known themes', () => {
        expect(checkThemes(['CRAFT', 'TEST'])).toEqual(ok(['CRAFT', 'TEST']))
    })

    it('should give no theme when there is none', () => {
        expect(checkThemes(undefined)).toEqual(ok([]))
    })

    it('should accept an empty list', () => {
        expect(checkThemes([])).toEqual(ok([]))
    })

    it('should refuse themes that are not a list', () => {
        expect(checkThemes('CRAFT')).toEqual(err('Les thèmes doivent être une liste'))
    })

    it('should refuse an unknown theme and name it', () => {
        expect(checkThemes(['CRAFT', 'FOO'])).toEqual(err('Thème inconnu : FOO'))
    })

    it('should cut a long unknown theme in its message', () => {
        expect(checkThemes(['A'.repeat(1_000_000)])).toEqual(err(`Thème inconnu : ${'A'.repeat(30)}…`))
    })

    it.each([[{}], [undefined], [null]])('should not show an unknown theme that is not a text (%j)', (theme) => {
        expect(checkThemes(['CRAFT', theme])).toEqual(err('Thème inconnu'))
    })

    it('should keep each theme once', () => {
        expect(checkThemes(['CRAFT', 'TEST', 'CRAFT'])).toEqual(ok(['CRAFT', 'TEST']))
    })

    it('should not share its list with the input', () => {
        const themes = ['CRAFT']
        const result = checkThemes(themes)

        themes.push('TEST')

        expect(result).toEqual(ok(['CRAFT']))
    })
})
