import { httpRequest, messageOf } from '@/src/client/api/http-client'
import type { TagCloudDto } from '@/src/adapters/presenters/tag-cloud-presenter'

const TAGS_API_URL = '/api/tags'

export async function getTagCloud(): Promise<TagCloudResponse> {
    const result = await httpRequest<TagCloudDto>(TAGS_API_URL, { method: 'GET' })
    if (!result.ok) {
        return {
            cloud: { tags: [], themes: [] },
            error: messageOf(result.error, 'Une erreur est survenue en récupérant les tags et les thèmes')
        }
    }
    return { cloud: { tags: result.value.tags, themes: result.value.themes }, error: null }
}

export type TagCloudResponse = { cloud: TagCloudDto; error: string | null }
