import { GloseComplete } from '@/src/core/domain/models/Glose'
import { GloseRepository } from '@/src/core/ports/glose-repository'

const copyOf = (glose: GloseComplete): GloseComplete => ({ ...glose, themes: [...glose.themes] })

export const inMemoryGloseRepository = (
    initial: GloseComplete[] = []
): GloseRepository & { gloses: GloseComplete[] } => {
    const gloses = initial.map(copyOf)
    let nextId = gloses.reduce((max, glose) => Math.max(max, glose.id), 0) + 1
    return {
        gloses,
        async findAll() {
            return gloses.map(copyOf)
        },
        async findById(id) {
            const glose = gloses.find((candidate) => candidate.id === id)
            return glose ? copyOf(glose) : null
        },
        async save({ createdAt, introductionYear, ...glose }) {
            const saved = copyOf({
                ...glose,
                id: nextId++,
                created_at: createdAt.toISOString(),
                introduction_year: introductionYear
            })
            gloses.push(saved)
            return copyOf(saved)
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
    introduction_year: null,
    ...overrides
})
