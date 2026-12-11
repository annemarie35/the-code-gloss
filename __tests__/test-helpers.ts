import { vi } from 'vitest'
import { GloseComplete } from '@/src/core/domain/models/Glose'
import { GloseDto, toGloseDto } from '@/src/adapters/presenters/glose-presenter'

export function createMockApiResponse() {
    const json = vi.fn()
    const send = vi.fn()
    const setHeader = vi.fn()
    const res = { status: vi.fn().mockReturnValue({ json, send }), setHeader }
    return { res, json, send, setHeader }
}

export function createMockFetchResponse(options: Partial<Template> = {}) {
    return {
        json: options.ok ? () => new Promise((resolve) => resolve({ gloses: options.data })) : undefined,
        ok: true,
        status: options.ok ? 200 : 500,
        ...options
    }
}

type Data = Record<string, unknown>[]
type Template = {
    status: number
    ok: boolean
    data?: Data
    json?: (() => Promise<unknown>) | undefined | (() => Data)
}

export const gloses: GloseComplete[] = [
    {
        created_at: '2025-01-02T15:52:46.963Z',
        description: 'Invented by Alistair Cockburn in 2005',
        id: 8,
        tags: 'Craft, Architecture',
        title: 'Hexagonale architecture',
        themes: ['CRAFT'],
        introduction_year: 2005
    }
]

export const glosesDto: GloseDto[] = gloses.map(toGloseDto)
