import { Theme } from '@/src/core/domain/theme/Theme'

export type LabelledItemKind = 'glose' | 'person' | 'quote'

export type LabelledItem = {
    kind: LabelledItemKind
    tags: string | null
    themes: Theme[]
}
