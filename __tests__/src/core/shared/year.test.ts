import { describe, expect, it } from 'vitest'
import { latestYearOnEarth } from '@/src/core/shared/year'

describe('latestYearOnEarth', () => {
    it('should give the year of the date during the year', () => {
        expect(latestYearOnEarth(new Date('2026-12-22T10:00:00.000Z'))).toBe(2026)
    })

    it('should give the next year on the evening of 31 December in UTC, already 1 January further east', () => {
        expect(latestYearOnEarth(new Date('2026-12-31T10:00:00.000Z'))).toBe(2027)
    })

    it('should keep the year until 14 hours before midnight in UTC', () => {
        expect(latestYearOnEarth(new Date('2026-12-31T09:59:59.999Z'))).toBe(2026)
    })
})
