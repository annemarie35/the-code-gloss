import { Theme } from '@/src/core/domain/theme/Theme'
import { ThemePill } from '@/src/components/ui/theme-pill'

type ThemePillsProps = {
    themes: Theme[]
}

export function ThemePills({ themes }: ThemePillsProps) {
    return (
        <>
            {themes.map((theme) => (
                <ThemePill key={theme} theme={theme} />
            ))}
        </>
    )
}
