import { Theme } from '@/src/core/domain/theme/Theme'

export type Person = {
    id: number
    firstName: string
    lastName: string | null
    nickname: string | null
    blogUrl: string | null
    linkedinUrl: string | null
    biography: string | null
    yearOfBirth: number | null
    tags: string | null
    themes: Theme[]
    createdAt: Date | null
}
