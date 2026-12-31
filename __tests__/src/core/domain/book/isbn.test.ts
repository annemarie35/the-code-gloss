import { describe, expect, it } from 'vitest'
import { normalizeIsbn } from '@/src/core/domain/book/isbn'
import { invalidIsbn } from '@/src/core/domain/book/book-errors'
import { err, ok } from '@/src/core/shared/result'

describe('normalizeIsbn', () => {
    it.each([
        ['9780321125217', '9780321125217'],
        ['978-0-321-12521-7', '9780321125217'],
        [' 978 0 321 12521 7 ', '9780321125217'],
        ['9791034304608', '9791034304608']
    ])('should keep the valid ISBN-13 %s as %s', (value, isbn13) => {
        expect(normalizeIsbn(value)).toEqual(ok(isbn13))
    })

    it.each([
        ['0321125215', '9780321125217'],
        ['0-321-14653-0', '9780321146533'],
        ['080442957X', '9780804429573'],
        ['080442957x', '9780804429573'],
        ['1680502395', '9781680502398']
    ])('should convert the valid ISBN-10 %s to the ISBN-13 %s', (value, isbn13) => {
        expect(normalizeIsbn(value)).toEqual(ok(isbn13))
    })

    it.each(['', '   ', '978032112521', '97803211252170', '032112521', 'abcdefghij', '978032112521X', '0321X25215'])(
        'should refuse %j, which has neither 10 nor 13 digits',
        (value) => {
            expect(normalizeIsbn(value)).toEqual(
                err(invalidIsbn('The ISBN must have 10 or 13 digits, hyphens and spaces allowed'))
            )
        }
    )

    it('should refuse a 13 digit number that does not start with 978 or 979', () => {
        expect(normalizeIsbn('4006381333931')).toEqual(err(invalidIsbn('An ISBN-13 starts with 978 or 979')))
    })

    it.each(['9780321125218', '0321125216', '0804429570'])('should refuse %s, whose check digit is wrong', (value) => {
        expect(normalizeIsbn(value)).toEqual(err(invalidIsbn('The check digit of the ISBN is wrong')))
    })

    it('should refuse a missing ISBN', () => {
        expect(normalizeIsbn(undefined)).toEqual(
            err(invalidIsbn('The ISBN must have 10 or 13 digits, hyphens and spaces allowed'))
        )
    })
})
