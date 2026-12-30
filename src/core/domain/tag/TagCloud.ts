import { Theme } from '@/src/core/domain/theme/Theme'

export type Usage = {
    total: number
    gloses: number
    people: number
    quotes: number
}

export type TagUsage = Usage & { name: string }

export type ThemeUsage = Usage & { theme: Theme }

export type TagCloud = {
    tags: TagUsage[]
    themes: ThemeUsage[]
}

export type TagCloudFilter = 'all' | 'tags' | 'themes'

export type CloudLabel = Usage & {
    kind: 'tag' | 'theme'
    label: string
}
