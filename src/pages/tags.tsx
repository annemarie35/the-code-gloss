import { useEffect, useState } from 'react'
import PageLayout from '@/src/pages/pageLayout'
import TagCloud from '@/src/components/tag-cloud'
import TagCloudFilter from '@/src/components/tag-cloud-filter'
import { getTagCloud } from '@/src/client/api/tags-api'
import type { TagCloudDto } from '@/src/adapters/presenters/tag-cloud-presenter'
import { labelsToShow } from '@/src/core/domain/tag/labels-to-show'
import { TagCloudFilter as Filter } from '@/src/core/domain/tag/TagCloud'
import GlossQuestion from '@/src/components/gloss-question.tsx'

const EMPTY_CLOUD: TagCloudDto = { tags: [], themes: [] }

const TITLES: Record<Filter, string> = {
    all: 'Tags & Themes',
    tags: 'Tags',
    themes: 'Thèmes'
}

export default function TagsPage() {
    const [cloud, setCloud] = useState<TagCloudDto>(EMPTY_CLOUD)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [filter, setFilter] = useState<Filter>('all')

    useEffect(() => {
        let current = true
        getTagCloud().then(({ cloud, error }) => {
            if (!current) return
            setLoading(false)
            setError(error ?? '')
            if (!error) setCloud(cloud)
        })
        return () => {
            current = false
        }
    }, [])

    return (
        <PageLayout title="Tags">
            <GlossQuestion />
            <TagCloudFilter selected={filter} onChange={setFilter} />
            <TagCloud
                title={TITLES[filter]}
                loading={loading}
                error={error}
                labels={labelsToShow(cloud, filter)}
                emptyMessage={filter === 'themes' ? 'Aucun thème pour le moment' : undefined}
            />
        </PageLayout>
    )
}
