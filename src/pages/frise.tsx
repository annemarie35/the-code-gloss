import PageLayout from '@/src/pages/pageLayout'
import { useEffect, useState } from 'react'
import { listGloses } from '@/src/client/api/gloses-api'
import GlossTimeline from '@/src/components/gloss-timeline'
import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'

export default function FrisePage() {
    const [gloses, setGloses] = useState<GloseDto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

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

    return (
        <div>
            <PageLayout title="Frise chronologique">
                {loading && <p>Chargement des données en cours</p>}
                {error && <p className="text-red-600">{error}</p>}
                {!loading && !error && <GlossTimeline gloses={gloses} />}
            </PageLayout>
        </div>
    )
}
