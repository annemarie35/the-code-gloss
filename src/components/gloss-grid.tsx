import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import GlossCard, { GlossCardGlose, GlossTerm } from '@/src/components/gloss-card'
import { ADD_GLOSS_ID } from '@/src/components/gloss-terms-form.tsx'
import { ListHeading } from '@/src/components/ui/list-heading'

type GlossGridProps = {
    cards?: GloseDto[]
    emptyMessage?: string
}

const defaultGlossData: GloseDto[] = [
    {
        id: 1,
        title: 'Hexagonale architecture',
        description: 'Invented by Alistair Cockburn in 2005',
        createdAt: '2023-05-10T00:00:00.000Z',
        tags: 'Craft, Architecture',
        themes: [],
        introductionYear: null
    }
]

const tagColorMap: Record<string, string> = {
    API: 'bg-red-500',
    Architecture: 'bg-red-300',
    Backend: 'bg-indigo-500',
    CSS: 'bg-pink-500',
    Craft: 'bg-red-200',
    default: 'bg-gray-500',
    Frontend: 'bg-purple-500',
    HTML: 'bg-orange-500',
    JavaScript: 'bg-yellow-500',
    'Next.js': 'bg-black',
    React: 'bg-green-500',
    Routing: 'bg-violet-500',
    Redux: 'bg-purple-700',
    SSR: 'bg-teal-500',
    Test: 'bg-blue-500',
    TypeScript: 'bg-blue-700'
}

export const transformData = (gloses: GloseDto[]): GlossCardGlose[] => {
    let nextTagId = 1

    return gloses.map((rawGlose) => {
        const tagNames = rawGlose.tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean)

        const tags: GlossTerm[] = tagNames.map((tagName) => {
            const color = tagColorMap[tagName] || tagColorMap.default
            return {
                id: nextTagId++,
                name: tagName,
                color
            }
        })

        return {
            id: rawGlose.id,
            title: rawGlose.title,
            description: rawGlose.description,
            createdAt: rawGlose.createdAt,
            tags,
            themes: rawGlose.themes,
            introductionYear: rawGlose.introductionYear
        }
    })
}

export default function GlossGrid({ cards = defaultGlossData, emptyMessage }: GlossGridProps) {
    const transformedGloses = transformData(cards)

    return (
        <div className="p-6 bg-gray-100 rounded-lg shadow-md">
            <ListHeading
                title={cards.length > 0 ? `Gloses Terms (${cards.length})` : 'Gloses Terms'}
                addHref={`/#${ADD_GLOSS_ID}`}
                addLabel="Add a gloss"
            />

            {cards.length === 0 ? (
                <p className="text-center text-gray-600">{emptyMessage}</p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {transformedGloses.map((glose) => (
                        <GlossCard key={glose.id} glose={glose} />
                    ))}
                </div>
            )}
        </div>
    )
}
