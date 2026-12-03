import { addGlose } from '@/src/client/api/gloses-api'

export type GlossTermsFormState = {
    message: string | null
    error: string | null
}

const textOf = (formData: FormData, name: string) => String(formData.get(name) ?? '')

export async function addGlossTermAction(
    _previousState: GlossTermsFormState,
    formData: FormData
): Promise<GlossTermsFormState> {
    const response = await addGlose({
        title: textOf(formData, 'glose-title'),
        description: textOf(formData, 'glose-description'),
        tags: textOf(formData, 'glose-tags'),
        themes: formData.getAll('glose-theme').map(String)
    })
    if (response.glose === null) return { message: null, error: response.error }
    return { message: `Nouveau terme ${response.glose.title} ajouté avec succès`, error: null }
}
