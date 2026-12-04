import { httpClient } from '@/src/lib/http'
import { GloseComplete } from '@/src/core/domain/models/Glose'

export async function getAllGlosesTerms(): Promise<Gloses> {
    try {
        const { gloses } = await httpClient({
            url: 'http://localhost:3000/api/gloses',
            requestConfig: {
                method: 'GET',
                headers: new Headers(),
                mode: 'cors'
            }
        })
        return { message: null, error: null, gloses }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
        return { message: null, error: 'Une erreur est survenue en récupérant la liste des gloses', gloses: [] }
    }
}

export type Gloses = {
    message: null | string
    gloses: GloseComplete[]
    error: null | string
}
