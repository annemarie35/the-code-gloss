import { useRef, useState } from 'react'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'
import FoodCard from '@/src/components/food-card'
import FoodEditDialog from '@/src/components/food-edit-dialog'
import { ADD_FOOD_ID } from '@/src/components/food-form'
import MediaTypeFilter from '@/src/components/media-type-filter'
import ThemeFilter from '@/src/components/theme-filter'
import { ListHeading } from '@/src/components/ui/list-heading'
import { filterByMediaType, MediaTypeFilter as MediaFilter } from '@/src/core/domain/food/filter-by-media-type'
import { filterByThemes, toggleTheme } from '@/src/core/domain/theme/filter-by-themes'
import { Theme } from '@/src/core/domain/theme/Theme'

export const EAGER_THUMBNAILS = 3

type FoodListProps = {
    loading: boolean
    food: FoodItemDto[]
    error: string
    onDelete?: (id: number) => Promise<string | null>
    onSaved?: (item: FoodItemDto) => void
}

export const shownCount = (count: number): string =>
    count === 0 ? 'Aucun lien affiché' : `${count} lien${count > 1 ? 's' : ''} affiché${count > 1 ? 's' : ''}`

export default function FoodList({ loading, food, error, onDelete, onSaved }: FoodListProps) {
    const titleRef = useRef<HTMLHeadingElement>(null)
    const [mediaType, setMediaType] = useState<MediaFilter>('ALL')
    const [themes, setThemes] = useState<Theme[]>([])
    const [editing, setEditing] = useState<FoodItemDto | null>(null)
    const [announcement, setAnnouncement] = useState('')
    const showFood = food.length > 0 || (!loading && !error)
    const visibleOf = (filter: MediaFilter, selected: Theme[]) =>
        filterByThemes(filterByMediaType(food, filter), selected)
    const visible = visibleOf(mediaType, themes)
    const filtering = mediaType !== 'ALL' || themes.length > 0

    const changeMediaType = (filter: MediaFilter) => {
        setMediaType(filter)
        setAnnouncement(shownCount(visibleOf(filter, themes).length))
    }

    const changeThemes = (theme: Theme) => {
        const selected = toggleTheme(themes, theme)
        setThemes(selected)
        setAnnouncement(shownCount(visibleOf(mediaType, selected).length))
    }

    const saved = (item: FoodItemDto) => {
        setEditing(null)
        setAnnouncement(`Lien « ${item.title} » modifié avec succès`)
        onSaved?.(item)
    }

    return (
        <>
            {loading && <div>Chargement des données en cours</div>}
            {error && <p>{error}</p>}
            {showFood && (
                <div className="p-6 bg-gray-100 rounded-lg shadow-md">
                    <ListHeading
                        title={visible.length > 0 ? `Food (${visible.length})` : 'Food'}
                        addHref={`/food#${ADD_FOOD_ID}`}
                        addLabel="Add a link"
                        titleRef={titleRef}
                    />
                    {food.length > 0 && (
                        <>
                            <MediaTypeFilter selected={mediaType} onChange={changeMediaType} />
                            <ThemeFilter selectedThemes={themes} onToggle={changeThemes} />
                        </>
                    )}
                    <p role="status" className="sr-only">
                        {announcement}
                    </p>
                    {visible.length === 0 ? (
                        <p className="text-center text-gray-600">
                            {filtering && food.length > 0 ? 'Aucun lien pour ces filtres' : 'Aucun lien pour le moment'}
                        </p>
                    ) : (
                        <ul role="list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {visible.map((item, index) => (
                                <li key={item.id}>
                                    <FoodCard
                                        item={item}
                                        lazy={index >= EAGER_THUMBNAILS}
                                        onEdit={onSaved ? setEditing : undefined}
                                        onDelete={onDelete}
                                        onDeleted={() => titleRef.current?.focus()}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                    {onSaved && <FoodEditDialog item={editing} onClose={() => setEditing(null)} onSaved={saved} />}
                </div>
            )}
        </>
    )
}
