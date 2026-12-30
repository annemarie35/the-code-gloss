import { CloudLabel } from '@/src/core/domain/tag/TagCloud'
import { SizeLevel, sizeLevel } from '@/src/core/domain/tag/size-level'

type TagCloudProps = {
    title: string
    loading: boolean
    error: string
    labels: CloudLabel[]
    emptyMessage?: string
}

const SIZE_CLASSES: Record<SizeLevel, string> = {
    1: 'text-sm',
    2: 'text-base',
    3: 'text-xl',
    4: 'text-2xl',
    5: 'text-4xl'
}

const TAG_COLOR_CLASSES: Record<SizeLevel, string> = {
    1: 'text-[#6B1E5B]',
    2: 'text-[#6B1E5B]',
    3: 'text-[#BE185D]',
    4: 'text-[#C4338E]',
    5: 'text-[#D53815]'
}

const THEME_CLASSES = 'inline-block px-3 py-0.5 rounded-full border border-gray-300 bg-white text-gray-700'

const count = (value: number, singular: string, plural: string) => `${value} ${value === 1 ? singular : plural}`

export const usageDescription = ({ kind, total, gloses, people, quotes }: CloudLabel): string =>
    [
        kind === 'theme' ? 'thème' : null,
        count(total, 'utilisation', 'utilisations'),
        gloses > 0 ? count(gloses, 'glose', 'gloses') : null,
        people > 0 ? count(people, 'personne', 'personnes') : null,
        quotes > 0 ? count(quotes, 'citation', 'citations') : null
    ]
        .filter(Boolean)
        .join(', ')

const labelClasses = (label: CloudLabel, level: SizeLevel) =>
    `${SIZE_CLASSES[level]} leading-tight ${label.kind === 'theme' ? THEME_CLASSES : TAG_COLOR_CLASSES[level]}`

export default function TagCloud({
    title,
    loading,
    error,
    labels,
    emptyMessage = 'Aucun tag pour le moment'
}: TagCloudProps) {
    const showCloud = labels.length > 0 || (!loading && !error)
    const max = Math.max(1, ...labels.map(({ total }) => total))

    return (
        <>
            {loading && <div>Chargement des données en cours</div>}
            {error && <p>{error}</p>}
            {showCloud && (
                <div className="p-6 bg-gray-100 rounded-lg shadow-md">
                    <h1 className="text-3xl font-bold mb-8 text-center text-gray-800">
                        {labels.length > 0 ? `${title} (${labels.length})` : title}
                    </h1>
                    {labels.length === 0 ? (
                        <p className="text-center text-gray-600">{emptyMessage}</p>
                    ) : (
                        <ul role="list" className="flex flex-wrap justify-center items-baseline gap-x-6 gap-y-4">
                            {labels.map((label) => (
                                <li key={`${label.kind}:${label.label}`}>
                                    <span className={labelClasses(label, sizeLevel(label.total, max))}>
                                        {label.label}
                                    </span>
                                    <span className="sr-only"> : {usageDescription(label)}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </>
    )
}
