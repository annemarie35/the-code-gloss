import type { PersonDto } from '@/src/adapters/presenters/person-presenter'
import PeopleGrid from '@/src/components/people-grid'

export default function PeopleList({
    loading = false,
    peopleList = [],
    error = '',
    onDelete,
    deletingIds,
    deletionErrors
}: PeopleListProps) {
    const hasPeople = peopleList.length > 0
    return (
        <>
            {loading && <div>{'Chargement des données en cours'}</div>}
            <p>{error}</p>
            <div>
                {hasPeople && (
                    <PeopleGrid
                        people={peopleList}
                        onDelete={onDelete}
                        deletingIds={deletingIds}
                        deletionErrors={deletionErrors}
                    />
                )}
            </div>
        </>
    )
}

type PeopleListProps = {
    loading: boolean
    peopleList: PersonDto[]
    error: string
    onDelete?: (id: number) => void
    deletingIds?: number[]
    deletionErrors?: Record<number, string>
}
