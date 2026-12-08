import type { PersonDto } from '@/src/adapters/presenters/person-presenter'
import { isWebUrl } from '@/src/core/domain/person/is-web-url'
import { formatDate } from '@/src/helpers/date-formatter'

type PersonCard = {
    id: number
    fullName: string
    nickname: string | null
    biography: string | null
    yearOfBirth: number | null
    blogUrl: string | null
    linkedinUrl: string | null
    tags: string[]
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
        createdAt: '2023-05-10T00:00:00.000Z'
    }
]

type PeopleGridProps = {
    people?: PersonDto[]
    onDelete?: (id: number) => void
    deletingIds?: number[]
    deletionErrors?: Record<number, string>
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
        createdAt: person.createdAt
    }))
}

export default function PeopleGrid({
    people = defaultPeopleData,
    onDelete,
    deletingIds = [],
    deletionErrors = {}
}: PeopleGridProps) {
    const transformedPeople = transformPeople(people)

    return (
        <div className="p-6 bg-gray-100 min-h-screen">
            <h1 className="text-3xl font-bold mb-8 text-center text-gray-800">People</h1>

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
                                    <button
                                        onClick={() => onDelete(person.id)}
                                        disabled={deletingIds.includes(person.id)}
                                        className="text-red-500 text-sm hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        aria-label={`Supprimer ${person.fullName}`}
                                    >
                                        Supprimer
                                    </button>
                                )}
                            </div>
                            {deletionErrors[person.id] && (
                                <p role="alert" className="text-red-500 text-sm mt-2">
                                    {deletionErrors[person.id]}
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
