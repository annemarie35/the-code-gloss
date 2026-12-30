import { compareLabels } from '@/src/core/domain/tag/compare-labels'
import { LabelledItem, LabelledItemKind } from '@/src/core/domain/tag/LabelledItem'
import { TagCloud, TagUsage, ThemeUsage, Usage } from '@/src/core/domain/tag/TagCloud'
import { Theme, themeLabel } from '@/src/core/domain/theme/Theme'

const KIND_COUNTER = {
    glose: 'gloses',
    person: 'people',
    quote: 'quotes'
} as const satisfies Record<LabelledItemKind, keyof Omit<Usage, 'total'>>

type TagGroup = { spellings: Map<string, number>; usage: Usage }

const noUsage = (): Usage => ({ total: 0, gloses: 0, people: 0, quotes: 0 })

const tagKey = (tag: string) => tag.normalize('NFC').toLocaleLowerCase('fr')

const tagsOfItem = (tags: string | null): string[] => {
    const byKey = new Map<string, string>()
    for (const tag of (tags ?? '').split(',').map((t) => t.trim())) {
        if (tag && !byKey.has(tagKey(tag))) byKey.set(tagKey(tag), tag)
    }
    return [...byKey.values()]
}

const addUse = (usage: Usage, kind: LabelledItemKind) => {
    usage.total += 1
    usage[KIND_COUNTER[kind]] += 1
}

const mostUsedSpelling = (spellings: Map<string, number>): string =>
    [...spellings].sort(([a, aCount], [b, bCount]) => bCount - aCount || (a < b ? -1 : 1))[0][0]

const countTags = (items: LabelledItem[]): TagUsage[] => {
    const groups = new Map<string, TagGroup>()
    for (const { kind, tags } of items) {
        for (const tag of tagsOfItem(tags)) {
            const group = groups.get(tagKey(tag)) ?? { spellings: new Map(), usage: noUsage() }
            group.spellings.set(tag, (group.spellings.get(tag) ?? 0) + 1)
            addUse(group.usage, kind)
            groups.set(tagKey(tag), group)
        }
    }
    return [...groups.values()]
        .map(({ spellings, usage }) => ({ name: mostUsedSpelling(spellings), ...usage }))
        .sort((a, b) => compareLabels(a.name, b.name))
}

const countThemes = (items: LabelledItem[]): ThemeUsage[] => {
    const usages = new Map<Theme, Usage>()
    for (const { kind, themes } of items) {
        for (const theme of new Set(themes)) {
            const usage = usages.get(theme) ?? noUsage()
            addUse(usage, kind)
            usages.set(theme, usage)
        }
    }
    return [...usages]
        .map(([theme, usage]) => ({ theme, ...usage }))
        .sort((a, b) => compareLabels(themeLabel(a.theme), themeLabel(b.theme)))
}

export const countLabels = (items: LabelledItem[]): TagCloud => ({
    tags: countTags(items),
    themes: countThemes(items)
})
