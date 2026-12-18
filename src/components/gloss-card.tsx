import type { GloseDto } from '@/src/adapters/presenters/glose-presenter'
import { formatDate } from '@/src/helpers/date-formatter.ts'
import { ThemePills } from '@/src/components/ui/theme-pills'
import { TagPill } from '@/src/components/ui/tag-pill'
import RevisionSheetDialog from '@/src/components/revision-sheet-dialog'

export type GlossTerm = {
    id: number
    name: string
    color: string
}

export type GlossCardGlose = Omit<GloseDto, 'tags'> & { tags: GlossTerm[] }

type GlossCardProps = {
    glose: GlossCardGlose
}

export default function GlossCard({ glose }: GlossCardProps) {
    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
            <div className="p-6">
                <h2 className="text-xl font-semibold mb-2 text-gray-800">{glose.title}</h2>
                <p className="text-gray-600 mb-4">{glose.description}</p>

                {glose.introductionYear !== null && (
                    <dl className="flex gap-1 text-sm text-gray-500 mb-2">
                        <dt className="font-medium">Introduit en</dt>
                        <dd>
                            <time dateTime={String(glose.introductionYear)}>{glose.introductionYear}</time>
                        </dd>
                    </dl>
                )}

                {glose.createdAt && (
                    <div className="text-sm text-gray-500 mb-4 ">
                        <span className="inline-block">
                            <span className="font-medium">Créé le:</span> {formatDate(glose.createdAt)}
                        </span>
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    {glose.tags.map((tag) => (
                        <TagPill key={tag.id} name={tag.name} color={tag.color} />
                    ))}
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                    <ThemePills themes={glose.themes} />
                </div>

                <div className="mt-4">
                    <RevisionSheetDialog gloseId={glose.id} gloseTitle={glose.title} />
                </div>
            </div>
        </div>
    )
}
