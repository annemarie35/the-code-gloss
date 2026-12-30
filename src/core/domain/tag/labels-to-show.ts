import { compareLabels } from '@/src/core/domain/tag/compare-labels'
import { CloudLabel, TagCloud, TagCloudFilter } from '@/src/core/domain/tag/TagCloud'
import { themeLabel } from '@/src/core/domain/theme/Theme'

export const labelsToShow = (cloud: TagCloud, filter: TagCloudFilter): CloudLabel[] => {
    const tags: CloudLabel[] =
        filter === 'themes' ? [] : cloud.tags.map(({ name, ...usage }) => ({ kind: 'tag', label: name, ...usage }))
    const themes: CloudLabel[] =
        filter === 'tags'
            ? []
            : cloud.themes.map(({ theme, ...usage }) => ({ kind: 'theme', label: themeLabel(theme), ...usage }))
    return [...tags, ...themes].sort((a, b) => compareLabels(a.label, b.label))
}
