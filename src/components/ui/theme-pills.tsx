import { Theme } from '@/src/core/domain/models/Glose'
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
