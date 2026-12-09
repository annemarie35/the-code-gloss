import type { PersonDto } from '@/src/adapters/presenters/person-presenter'
import PeopleGrid from '@/src/components/people-grid'

export default function PeopleList({ loading = false, peopleList = [], error = '', onDelete }: PeopleListProps) {
    const showGrid = peopleList.length > 0 || (!loading && !error)
    return (
        <>
            {loading && <div>{'Chargement des données en cours'}</div>}
            <p>{error}</p>
            <div>{showGrid && <PeopleGrid people={peopleList} onDelete={onDelete} />}</div>
        </>
    )
}

type PeopleListProps = {
    loading: boolean
    peopleList: PersonDto[]
    error: string
    onDelete?: (id: number) => Promise<string | null>
}
