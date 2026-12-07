import { PersonError } from '@/src/core/domain/person/person-errors'

export const personErrorStatus = {
    'invalid-person': 400
} as const satisfies Record<PersonError['kind'], number>
