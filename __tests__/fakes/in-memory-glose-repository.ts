import { GloseComplete } from '@/src/core/domain/models/Glose'
import { GloseRepository } from '@/src/core/ports/glose-repository'

export const inMemoryGloseRepository = (gloses: GloseComplete[] = []): GloseRepository => ({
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
