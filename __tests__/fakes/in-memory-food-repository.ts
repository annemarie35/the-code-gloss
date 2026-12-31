import { FoodItem } from '@/src/core/domain/food/FoodItem'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { FoodRepository } from '@/src/core/ports/food-repository'

type StoredItem = Omit<FoodItem, 'hasThumbnail'>

export const inMemoryFoodRepository = (
    initial: FoodItem[] = [],
    initialThumbnails: Record<number, Thumbnail> = {}
): FoodRepository & { thumbnails: Map<number, Thumbnail> } => {
    let items: StoredItem[] = initial.map(({ hasThumbnail: _hasThumbnail, ...item }) => ({ ...item }))
    const thumbnails = new Map(Object.entries(initialThumbnails).map(([id, thumbnail]) => [Number(id), thumbnail]))
    let nextId = items.reduce((max, item) => Math.max(max, item.id), 0) + 1
    const withThumbnail = (item: StoredItem): FoodItem => ({ ...item, hasThumbnail: thumbnails.has(item.id) })

    return {
        thumbnails,
        async findAll() {
            return items.map(withThumbnail)
        },
        async findById(id) {
            const item = items.find((candidate) => candidate.id === id)
            return item ? withThumbnail(item) : null
        },
        async save(item, thumbnail) {
            const saved = { ...item, id: nextId++ }
            items.push(saved)
            if (thumbnail) thumbnails.set(saved.id, thumbnail)
            return withThumbnail(saved)
        },
        async update(id, revision, thumbnail) {
            const index = items.findIndex((candidate) => candidate.id === id)
            if (index === -1) return null
            items[index] = { ...items[index], ...revision }
            if (thumbnail.kind === 'remove') thumbnails.delete(id)
            if (thumbnail.kind === 'replace') thumbnails.set(id, thumbnail.thumbnail)
            return withThumbnail(items[index])
        },
        async delete(id) {
            items = items.filter((item) => item.id !== id)
            thumbnails.delete(id)
        },
        async findThumbnail(id) {
            return thumbnails.get(id) ?? null
        }
    }
}

export const aFoodItem = (overrides: Partial<FoodItem> = {}): FoodItem => ({
    id: 1,
    title: 'Is TDD dead?',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    description: 'Une série de conversations sur la place du TDD.',
    author: 'Martin Fowler, Kent Beck, David Heinemeier Hansson',
    mediaType: 'VIDEO',
    tags: 'TDD, Conversation',
    themes: ['TEST'],
    hasThumbnail: false,
    createdAt: new Date('2026-12-28T10:00:00.000Z'),
    updatedAt: new Date('2026-12-28T10:00:00.000Z'),
    ...overrides
})

export const aThumbnail = (overrides: Partial<Thumbnail> = {}): Thumbnail => ({
    contentType: 'image/png',
    bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    ...overrides
})
