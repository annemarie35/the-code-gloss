import PeopleForm from '@/src/components/people-form'
import PeopleList from '@/src/components/people-list'
import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useRef, useState } from 'react'
import { deletePerson, listPeople } from '@/src/client/api/people-api'
import type { PersonDto } from '@/src/adapters/presenters/person-presenter'

export default function PeoplePage() {
    const [data, setData] = useState<PersonDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [deletionErrors, setDeletionErrors] = useState<Record<number, string>>({})
    const [deletingIds, setDeletingIds] = useState<number[]>([])
    const lastRead = useRef(0)
    const deletedIds = useRef(new Set<number>())

    const fetchPeople = async () => {
        const read = ++lastRead.current
        const { people, error } = await listPeople()
        if (read !== lastRead.current) return
        setLoading(false)
        setError(error ?? '')
        if (!error) setData(people.filter(({ id }) => !deletedIds.current.has(id)))
    }

    useEffect(() => {
        fetchPeople()
    }, [])

    const handleDelete = async (id: number) => {
        setDeletionErrors((prev) => ({ ...prev, [id]: '' }))
        setDeletingIds((prev) => [...prev, id])
        const { error } = await deletePerson(id)
        setDeletingIds((prev) => prev.filter((deletingId) => deletingId !== id))
        if (error) {
            setDeletionErrors((prev) => ({ ...prev, [id]: error }))
            return
        }
        deletedIds.current.add(id)
        setData((prev) => prev.filter((p) => p.id !== id))
    }

    return (
        <div>
            <PageLayout title="People">
                <PeopleForm onSuccess={fetchPeople} />
                <PeopleList
                    loading={loading}
                    peopleList={data}
                    error={error}
                    onDelete={handleDelete}
                    deletingIds={deletingIds}
                    deletionErrors={deletionErrors}
                />
            </PageLayout>
        </div>
    )
}
