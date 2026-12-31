import Image from 'next/image'
import type { FoodItemDto } from '@/src/adapters/presenters/food-presenter'
import DeletionDialog from '@/src/components/deletion-dialog'
import { TagPill } from '@/src/components/ui/tag-pill'
import { ThemePill } from '@/src/components/ui/theme-pill'
import { tagsOf } from '@/src/components/quotes-list'
import { FOCUS_CLASSES } from '@/src/components/navbar'
import { MediaType, mediaTypeLabel } from '@/src/core/domain/food/MediaType'
import { formatDate } from '@/src/helpers/date-formatter'

export const THUMBNAIL_WIDTH = 640
export const THUMBNAIL_HEIGHT = 360

const PLACEHOLDER_ICONS = {
    ARTICLE: '📄',
    VIDEO: '🎬',
    PODCAST: '🎧',
    OTHER: '🔗'
} as const satisfies Record<MediaType, string>

const ACTION_CLASSES = 'min-h-6 min-w-6 px-2 text-sm'

type FoodCardProps = {
    item: FoodItemDto
    lazy: boolean
    onEdit?: (item: FoodItemDto) => void
    onDelete?: (id: number) => Promise<string | null>
    onDeleted?: () => void
}

export const foodItemName = ({ title }: Pick<FoodItemDto, 'title'>): string => `le lien « ${title} »`

function Thumbnail({ item, lazy }: Pick<FoodCardProps, 'item' | 'lazy'>) {
    if (item.thumbnailUrl === null) {
        return (
            <div
                aria-hidden="true"
                data-testid="thumbnail-placeholder"
                className="w-full aspect-video flex items-center justify-center bg-[#FFE9F3] text-5xl"
            >
                {PLACEHOLDER_ICONS[item.mediaType]}
            </div>
        )
    }
    return (
        <Image
            src={item.thumbnailUrl}
            alt=""
            width={THUMBNAIL_WIDTH}
            height={THUMBNAIL_HEIGHT}
            unoptimized
            loading={lazy ? 'lazy' : 'eager'}
            className="w-full h-auto aspect-video object-cover bg-[#FFE9F3]"
        />
    )
}

function Dates({ createdAt, updatedAt }: Pick<FoodItemDto, 'createdAt' | 'updatedAt'>) {
    return (
        <p className="mt-4 text-sm text-gray-600">
            Ajouté le <time dateTime={createdAt}>{formatDate(createdAt)}</time>
            {updatedAt !== createdAt && (
                <>
                    , modifié le <time dateTime={updatedAt}>{formatDate(updatedAt)}</time>
                </>
            )}
        </p>
    )
}

export default function FoodCard({ item, lazy, onEdit, onDelete, onDeleted }: FoodCardProps) {
    const tags = tagsOf(item.tags)

    return (
        <article className="flex flex-col h-full bg-white rounded-lg shadow-md overflow-hidden">
            <Thumbnail item={item} lazy={lazy} />
            <header className="px-6 pt-4">
                <h2 className="text-xl font-semibold text-gray-800">
                    <a href={item.url} className={`underline underline-offset-2 hover:text-[#A3216B] ${FOCUS_CLASSES}`}>
                        {item.title}
                    </a>
                </h2>
                <p className="text-sm text-gray-600">
                    {mediaTypeLabel(item.mediaType)}
                    {item.author !== null && ` · ${item.author}`}
                </p>
            </header>
            <div className="px-6">
                {item.description !== null && (
                    <p className="mt-2 text-gray-800 whitespace-pre-line">{item.description}</p>
                )}
                {tags.length > 0 && (
                    <ul aria-label="Tags" className="flex flex-wrap gap-2 mt-4">
                        {tags.map((tag) => (
                            <li key={tag}>
                                <TagPill name={tag} color="bg-gray-600" />
                            </li>
                        ))}
                    </ul>
                )}
                {item.themes.length > 0 && (
                    <ul aria-label="Themes" className="flex flex-wrap gap-2 mt-4">
                        {item.themes.map((theme) => (
                            <li key={theme}>
                                <ThemePill theme={theme} />
                            </li>
                        ))}
                    </ul>
                )}
                <Dates createdAt={item.createdAt} updatedAt={item.updatedAt} />
            </div>
            {(onEdit || onDelete) && (
                <footer className="flex justify-end gap-2 mt-auto px-6 py-4">
                    {onEdit && (
                        <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className={`${ACTION_CLASSES} text-[#A3216B] hover:text-[#6E0B5B]`}
                        >
                            Modifier <span className="sr-only">{foodItemName(item)}</span>
                        </button>
                    )}
                    {onDelete && (
                        <DeletionDialog
                            name={foodItemName(item)}
                            failureMessage="Une erreur est survenue dans la suppression d'un lien"
                            onConfirm={() => onDelete(item.id)}
                            onDeleted={() => onDeleted?.()}
                        />
                    )}
                </footer>
            )}
        </article>
    )
}
