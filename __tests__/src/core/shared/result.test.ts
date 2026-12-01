import { describe, expect, expectTypeOf, it } from 'vitest'
import { err, ok, type Result } from '@/src/core/shared/result'

describe('Result', () => {
    //TODO voir si ces tests sont encore utiles après car là, ça teste typescript...
    describe('ok', () => {
        it('should wrap a value in a success', () => {
            expect(ok(42)).toEqual({ ok: true, value: 42 })
        })

        it('should accept undefined for an operation that returns nothing', () => {
            expect(ok(undefined)).toEqual({ ok: true, value: undefined })
        })
    })

    describe('err', () => {
        it('should wrap an error in a failure', () => {
            const error = { kind: 'not-found', message: 'Flux introuvable : 3' }

            expect(err(error)).toEqual({ ok: false, error })
        })
    })

    describe('narrowing', () => {
        type NotFound = { kind: 'not-found'; message: string }
        const find = (id: number): Result<string, NotFound> =>
            id === 1 ? ok('found') : err({ kind: 'not-found', message: `Flux introuvable : ${id}` })

        it('should give access to the value once ok is checked', () => {
            const result = find(1)

            if (!result.ok) throw new Error('expected a success')
            expectTypeOf(result.value).toEqualTypeOf<string>()
            expect(result.value).toBe('found')
        })

        it('should give access to the error once ok is checked', () => {
            const result = find(2)

            if (result.ok) throw new Error('expected a failure')
            expectTypeOf(result.error).toEqualTypeOf<NotFound>()
            expect(result.error).toEqual({ kind: 'not-found', message: 'Flux introuvable : 2' })
        })

        it('should be assignable to any Result with the same value or error type', () => {
            expectTypeOf(ok('found')).toExtend<Result<string, NotFound>>()
            expectTypeOf(err({ kind: 'not-found', message: '' })).toExtend<Result<string, NotFound>>()
        })

        it('should keep the literal kind of an error built without a declared return type', () => {
            const feedNotFound = (id: number) => err({ kind: 'not-found', message: `Flux introuvable : ${id}` })
            const result = feedNotFound(3)

            if (result.ok) throw new Error('expected a failure')
            expectTypeOf(result.error.kind).toEqualTypeOf<'not-found'>()
        })
    })

    describe('immutability', () => {
        it('should not let a caller reassign the fields of a result', () => {
            const success = ok('found')
            const failure = err({ kind: 'not-found' })

            // @ts-expect-error ok is readonly
            success.ok = false
            const other = ok('found')
            if (other.ok) {
                // @ts-expect-error value is readonly
                other.value = 'changed'
            }
            if (!failure.ok) {
                // @ts-expect-error error is readonly
                failure.error = { kind: 'not-found' }
            }
        })
    })
})
