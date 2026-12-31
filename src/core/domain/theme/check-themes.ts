import { isTheme, Theme } from '@/src/core/domain/theme/Theme'
import { err, ok, Result } from '@/src/core/shared/result'

const MAX_SHOWN_THEME_LENGTH = 30

const unknownThemeMessage = (theme: unknown) => {
    if (typeof theme !== 'string') return 'Thème inconnu'
    const shown = theme.length > MAX_SHOWN_THEME_LENGTH ? `${theme.slice(0, MAX_SHOWN_THEME_LENGTH)}…` : theme
    return `Thème inconnu : ${shown}`
}

export const checkThemes = (value: unknown): Result<Theme[], string> => {
    //TODO TOO MUCH WITH TYPESCRIPT
    if (value === undefined) return ok([])
    if (!Array.isArray(value)) return err('Themes should be a list')
    const unknownIndex = value.findIndex((theme) => !isTheme(theme))
    if (unknownIndex !== -1) return err(unknownThemeMessage(value[unknownIndex]))
    return ok([...new Set(value as Theme[])])
}
