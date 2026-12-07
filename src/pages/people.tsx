import PeopleForm from '@/src/components/people-form'
import PeopleList from '@/src/components/people-list'
import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useState } from 'react'
import { deletePerson } from '@/src/actions/people-actions'
import { listPeople } from '@/src/client/api/people-api'
import type { PersonDto } from '@/src/adapters/presenters/person-presenter'

export default function PeoplePage() {
    const [data, setData] = useState<PersonDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const fetchPeople = async () => {
        const { people, error } = await listPeople()
        setLoading(false)
        setError(error ?? '')
        if (!error) setData(people)
    }

    useEffect(() => {
        fetchPeople()
    }, [])

    const handleDelete = async (id: number) => {
        await deletePerson(id)
        setData((prev) => prev.filter((p) => p.id !== id))
    }

    return (
        <div>
            <PageLayout title="People">
                <PeopleForm onSuccess={fetchPeople} />
                <PeopleList loading={loading} peopleList={data} error={error} onDelete={handleDelete} />
            </PageLayout>
        </div>
    )
}
