import PeopleForm from '@/src/components/people-form'
import PeopleList from '@/src/components/people-list'
import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useRef, useState } from 'react'
import { deletePerson, listPeople } from '@/src/client/api/people-api'
import type { PersonDto } from '@/src/adapters/presenters/person-presenter'
import ThemeFilter from '@/src/components/theme-filter'
import { filterByThemes, toggleTheme } from '@/src/core/domain/theme/filter-by-themes'
import { Theme } from '@/src/core/domain/theme/Theme'
import GlossQuestion from '@/src/components/gloss-question.tsx'

const NO_THEMES: Theme[] = []

const withoutThemes = (person: PersonDto) => ({ ...person, themes: NO_THEMES })

export default function PeoplePage() {
    const [data, setData] = useState<PersonDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedThemes, setSelectedThemes] = useState<Theme[]>([])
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
        const { error } = await deletePerson(id)
        if (error) return error
        deletedIds.current.add(id)
        setData((prev) => prev.filter((p) => p.id !== id))
        return null
    }

    return (
        <div>
            <PageLayout title="People">
                <GlossQuestion />
                <ThemeFilter
                    selectedThemes={selectedThemes}
                    onToggle={(theme) => setSelectedThemes((previous) => toggleTheme(previous, theme))}
                />
                <PeopleList
                    loading={loading}
                    peopleList={filterByThemes(data.map(withoutThemes), selectedThemes)}
                    error={error}
                    onDelete={handleDelete}
                    emptyMessage={
                        data.length > 0 && selectedThemes.length > 0 ? 'Aucune personne pour ces thèmes' : undefined
                    }
                />
                <PeopleForm onSuccess={fetchPeople} />
            </PageLayout>
        </div>
    )
}
