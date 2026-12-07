import { httpRequest, HttpError } from '@/src/client/api/http-client'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'

const GLOSES_API_URL = '/api/gloses'

const messageOf = (error: HttpError, fallback: string) =>
    error.kind === 'http' && error.code ? error.message : fallback

export async function listGloses(): Promise<GlosesResponse> {
    const result = await httpRequest<{ gloses: GloseDto[] }>(GLOSES_API_URL, { method: 'GET' })
    if (!result.ok) {
        return {
            gloses: [],
            error: messageOf(result.error, 'Une erreur est survenue en récupérant la liste des gloses')
        }
    }
    return { gloses: result.value.gloses, error: null }
}

export async function addGlose(input: NewGloseRequest): Promise<AddGloseResponse> {
    const result = await httpRequest<{ glose: GloseDto }>(GLOSES_API_URL, {
        method: 'POST',
        body: JSON.stringify(input)
    })
    if (!result.ok) {
        return {
            glose: null,
            error: messageOf(result.error, "Une erreur est survenue dans l'ajout d'un nouveau terme")
        }
    }
    return { glose: result.value.glose, error: null }
}

export type GlosesResponse = { gloses: GloseDto[]; error: string | null }
export type NewGloseRequest = { title: string; description: string; tags: string; themes: string[] }
export type AddGloseResponse = { glose: GloseDto; error: null } | { glose: null; error: string }
