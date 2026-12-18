import { Theme } from '@/src/core/domain/models/Glose'

export const filterByThemes = <T extends { themes: Theme[] }>(gloses: T[], selectedThemes: Theme[]): T[] => {
    if (selectedThemes.length === 0) return gloses
    return gloses.filter((glose) => glose.themes.some((theme) => selectedThemes.includes(theme)))
}

export const toggleTheme = (selectedThemes: Theme[], theme: Theme): Theme[] =>
    selectedThemes.includes(theme) ? selectedThemes.filter((t) => t !== theme) : [...selectedThemes, theme]
