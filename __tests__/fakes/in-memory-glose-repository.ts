import { GloseComplete } from '@/src/core/domain/models/Glose'
import { GloseRepository } from '@/src/core/ports/glose-repository'

export const inMemoryGloseRepository = (
    initial: GloseComplete[] = []
): GloseRepository & { gloses: GloseComplete[] } => {
    const gloses = [...initial]
    let nextId = gloses.reduce((max, glose) => Math.max(max, glose.id), 0) + 1
    return {
        gloses,
        async findAll() {
            return [...gloses]
        },
        async save({ createdAt, ...glose }) {
            const saved = { ...glose, id: nextId++, created_at: createdAt.toISOString() }
            gloses.push(saved)
            return saved
        }
    }
}

export const aGlose = (overrides: Partial<GloseComplete> = {}): GloseComplete => ({
    id: 1,
    title: 'Mechanical sympathy',
    description: 'Write code that works with the hardware, not against it.',
    created_at: '2026-11-24T10:00:00.000Z',
    tags: 'performance, hardware',
    themes: ['SOFTWARE_ENGINEERING'],
    ...overrides
})
