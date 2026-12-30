import { LabelledItem } from '@/src/core/domain/tag/LabelledItem'
import { LabelledItemReader } from '@/src/core/ports/labelled-item-reader'

export const inMemoryLabelledItemReader = (items: LabelledItem[] = []): LabelledItemReader => ({
    async findAll() {
        return items.map((item) => ({ ...item, themes: [...item.themes] }))
    }
})
