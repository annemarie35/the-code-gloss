import type { PersonDto } from '@/src/adapters/presenters/person-presenter'
import { isWebUrl } from '@/src/core/domain/person/is-web-url'
import { formatDate } from '@/src/helpers/date-formatter'
import PersonDeletion from '@/src/components/person-deletion'
import { useRef } from 'react'
import { ListHeading } from '@/src/components/ui/list-heading'
import { ADD_PEOPLE_ID } from '@/src/components/people-form'
import { ThemePill } from '@/src/components/ui/theme-pill'
import { Theme } from '@/src/core/domain/theme/Theme'

type PersonCard = {
    id: number
    fullName: string
    nickname: string | null
    biography: string | null
    yearOfBirth: number | null
    blogUrl: string | null
    linkedinUrl: string | null
    tags: string[]
    themes: Theme[]
    createdAt: string | null
}

const defaultPeopleData: PersonDto[] = [
    {
        id: 1,
        firstName: 'Ada',
        lastName: 'Lovelace',
        nickname: 'ada_codes',
        blogUrl: null,
        linkedinUrl: null,
        biography: 'First programmer',
        yearOfBirth: 1815,
        tags: 'pioneer, math',
        themes: [],
        createdAt: '2023-05-10T00:00:00.000Z'
    }
]

type PeopleGridProps = {
    people?: PersonDto[]
    onDelete?: (id: number) => Promise<string | null>
    emptyMessage?: string
}

const webUrlOrNull = (url: string | null) => (url && isWebUrl(url) ? url : null)

export const transformPeople = (people: PersonDto[]): PersonCard[] => {
    return people.map((person) => ({
        id: person.id,
        fullName: [person.firstName, person.lastName].filter(Boolean).join(' '),
        nickname: person.nickname,
        biography: person.biography,
        yearOfBirth: person.yearOfBirth,
        blogUrl: webUrlOrNull(person.blogUrl),
        linkedinUrl: webUrlOrNull(person.linkedinUrl),
        tags: (person.tags ?? '')
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        themes: person.themes,
        createdAt: person.createdAt
    }))
}

export default function PeopleGrid({
    people = defaultPeopleData,
    onDelete,
    emptyMessage = 'Aucune personne pour le moment'
}: PeopleGridProps) {
    const transformedPeople = transformPeople(people)
    const titleRef = useRef<HTMLHeadingElement>(null)

    return (
        <div className="p-6 bg-gray-100 rounded-lg shadow-md">
            <ListHeading
                title={people.length > 0 ? `People (${people.length})` : 'People'}
                addHref={`/people#${ADD_PEOPLE_ID}`}
                addLabel="Add a person"
                titleRef={titleRef}
            />

            {transformedPeople.length === 0 && <p className="text-center text-gray-600">{emptyMessage}</p>}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {transformedPeople.map((person) => (
                    <div
                        key={person.id}
                        className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300"
                    >
                        <div className="p-6">
                            <h2 className="text-xl font-semibold mb-2 text-gray-800">{person.fullName}</h2>
                            {person.nickname && <p className="text-sm text-gray-500 mb-2">@{person.nickname}</p>}
                            {person.biography && <p className="text-gray-600 mb-4">{person.biography}</p>}
                            {person.yearOfBirth && <p className="text-sm text-gray-500 mb-2">{person.yearOfBirth}</p>}

                            {person.createdAt && (
                                <div className="text-sm text-gray-500 mb-4">
                                    <span className="inline-block">
                                        <span className="font-medium">Ajouté le:</span> {formatDate(person.createdAt)}
                                    </span>
                                </div>
                            )}

                            <div className="flex flex-wrap gap-2 mb-4">
                                {person.tags.map((tag, index) => (
                                    <span key={index} className="bg-gray-500 text-white text-xs px-2 py-1 rounded-full">
                                        {tag}
                                    </span>
                                ))}
                            </div>

                            {person.themes.length > 0 && (
                                <ul aria-label="Thèmes" className="flex flex-wrap gap-2 mb-4">
                                    {person.themes.map((theme) => (
                                        <li key={theme}>
                                            <ThemePill theme={theme} />
                                        </li>
                                    ))}
                                </ul>
                            )}

                            <div className="flex gap-4 items-center justify-between">
                                <div className="flex gap-4">
                                    {person.blogUrl && (
                                        <a
                                            href={person.blogUrl}
                                            className="text-blue-500 text-sm hover:underline"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Blog
                                        </a>
                                    )}
                                    {person.linkedinUrl && (
                                        <a
                                            href={person.linkedinUrl}
                                            className="text-blue-700 text-sm hover:underline"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            LinkedIn
                                        </a>
                                    )}
                                </div>
                                {onDelete && (
                                    <PersonDeletion
                                        fullName={person.fullName}
                                        onConfirm={() => onDelete(person.id)}
                                        onDeleted={() => titleRef.current?.focus()}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
