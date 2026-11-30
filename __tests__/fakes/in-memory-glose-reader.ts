import { GloseComplete } from '@/src/core/domain/models/Glose'
import { GloseReader } from '@/src/core/ports/glose-reader'

export const inMemoryGloseReader = (gloses: GloseComplete[] = []): GloseReader => ({
    async findAll() {
        return [...gloses]
    }
})

export const aGlose = (overrides: Partial<GloseComplete> = {}): GloseComplete => ({
    id: 1,
    title: 'Mechanical sympathy',
    description: 'Write code that works with the hardware, not against it.',
    created_at: '2026-11-24T10:00:00.000Z',
    tags: 'performance, hardware',
    themes: ['SOFTWARE_ENGINEERING'],
    ...overrides
})
