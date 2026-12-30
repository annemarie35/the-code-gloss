import GlossTermsForm, { ADD_GLOSS_ID } from '@/src/components/gloss-terms-form'
import GlossQuestion from '@/src/components/gloss-question'
import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useState } from 'react'
import { listGloses } from '@/src/client/api/gloses-api'
import GlossTermsList from '@/src/components/gloss-terms-list'
import ThemeFilter from '@/src/components/theme-filter'
import { filterByThemes, toggleTheme } from '@/src/core/domain/theme/filter-by-themes'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import { Theme } from '@/src/core/domain/theme/Theme'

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
                setError(error)
            }
            setData(gloses)
        }
        fetchDataForPosts()
    }, [])

    useEffect(() => {
        if (!loading && window.location.hash === `#${ADD_GLOSS_ID}`) {
            document.getElementById(ADD_GLOSS_ID)?.scrollIntoView()
        }
    }, [loading])

    const handleToggleTheme = (theme: Theme) => {
        setSelectedThemes((prev) => toggleTheme(prev, theme))
    }

    const filteredGloses = filterByThemes(data, selectedThemes)

    return (
        <div>
            <PageLayout title="✨ Make your code knowledge shine ✨">
                <GlossQuestion />
                <ThemeFilter selectedThemes={selectedThemes} onToggle={handleToggleTheme} />
                <GlossTermsList
                    loading={loading}
                    glosesList={filteredGloses}
                    error={error}
                    emptyMessage={
                        data.length > 0 && selectedThemes.length > 0 ? 'Aucune glose pour ces thèmes' : undefined
                    }
                />
                <GlossTermsForm />
            </PageLayout>
        </div>
    )
}
