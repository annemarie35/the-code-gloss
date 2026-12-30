import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import GlossGrid from '@/src/components/gloss-grid.tsx'

export default function GlossTermsList({
    loading = false,
    glosesList = [],
    error = '',
    emptyMessage = 'Aucune glose pour le moment'
}: GlossTermsListProps) {
    const isCards = glosesList.length > 0
    const isEmpty = !isCards && !loading && !error
    return (
        <>
            {loading && <div>{'Chargement des données en cours'}</div>}
            <p>{error}</p>
            {isEmpty && <p className="p-6 text-center text-gray-600">{emptyMessage}</p>}
            <div>{isCards && <GlossGrid cards={glosesList} />}</div>
        </>
    )
}

type GlossTermsListProps = {
    loading: boolean
    glosesList: GloseDto[]
    error: string
    emptyMessage?: string
}
