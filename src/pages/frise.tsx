import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useState } from 'react'
import { listGloses } from '@/src/client/api/gloses-api'
import GlossTimeline from '@/src/components/gloss-timeline'
import ThemeFilter from '@/src/components/theme-filter'
import { filterByThemes, toggleTheme } from '@/src/core/domain/theme/filter-by-themes'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import { Theme } from '@/src/core/domain/theme/Theme'
import GlossQuestion from '@/src/components/gloss-question.tsx'

export default function FrisePage() {
    const [gloses, setGloses] = useState<GloseDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [selectedThemes, setSelectedThemes] = useState<Theme[]>([])

    useEffect(() => {
        const loadGloses = async () => {
            const { gloses, error } = await listGloses()
            setLoading(false)
            if (error) {
                setError(error)
                return
            }
            setGloses(gloses)
        }
        loadGloses()
    }, [])

    const handleToggleTheme = (theme: Theme) => {
        setSelectedThemes((prev) => toggleTheme(prev, theme))
    }

    return (
        <div>
            <PageLayout title="Frise chronologique">
                <GlossQuestion />
                {loading && <div>Chargement des données en cours</div>}
                {error && <p className="text-red-600">{error}</p>}
                {!loading && !error && (
                    <>
                        <ThemeFilter selectedThemes={selectedThemes} onToggle={handleToggleTheme} />
                        <GlossTimeline
                            gloses={filterByThemes(gloses, selectedThemes)}
                            emptyMessage={
                                gloses.length > 0 && selectedThemes.length > 0
                                    ? 'Aucune glose pour ces thèmes'
                                    : undefined
                            }
                        />
                    </>
                )}
            </PageLayout>
        </div>
    )
}
