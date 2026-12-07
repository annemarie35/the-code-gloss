import GlossTermsForm from '@/src/components/gloss-terms-form'
import GlossQuestion from '@/src/components/gloss-question'
import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useState } from 'react'
import { listGloses } from '@/src/client/api/gloses-api'
import GlossTermsList from '@/src/components/gloss-terms-list'
import ThemeFilter from '@/src/components/theme-filter'
import { filterByThemes } from '@/src/core/domain/glose/filter-by-themes'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import { Theme } from '@/src/core/domain/models/Glose'

export default function Page() {
    const initialState: GloseDto[] = []
    const [data, setData] = useState(initialState)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedThemes, setSelectedThemes] = useState<Theme[]>([])

    useEffect(() => {
        const fetchDataForPosts = async () => {
            const { gloses, error } = await listGloses()
            setLoading(false)
            if (error) {
                setError('Une erreur est survenue.')
            }
            setData(gloses)
        }
        fetchDataForPosts()
    }, [])

    const handleToggleTheme = (theme: Theme) => {
        setSelectedThemes((prev) => (prev.includes(theme) ? prev.filter((t) => t !== theme) : [...prev, theme]))
    }

    const filteredGloses = filterByThemes(data, selectedThemes)

    return (
        <div>
            <PageLayout title="✨ Make your code knowledge shine ✨">
                <GlossQuestion />
                <GlossTermsForm />
                <ThemeFilter selectedThemes={selectedThemes} onToggle={handleToggleTheme} />
                <GlossTermsList loading={loading} glosesList={filteredGloses} error={error} />
            </PageLayout>
        </div>
    )
}
