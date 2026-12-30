import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import GlossGrid from '@/src/components/gloss-grid.tsx'

export default function GlossTermsList({
    loading = false,
    glosesList = [],
    error = '',
    emptyMessage = 'Aucune glose pour le moment'
}: GlossTermsListProps) {
    const showGrid = glosesList.length > 0 || (!loading && !error)
    return (
        <>
            {loading && <div>{'Chargement des données en cours'}</div>}
            <p>{error}</p>
            <div>{showGrid && <GlossGrid cards={glosesList} emptyMessage={emptyMessage} />}</div>
        </>
    )
}

type GlossTermsListProps = {
    loading: boolean
    glosesList: GloseDto[]
    error: string
    emptyMessage?: string
}
