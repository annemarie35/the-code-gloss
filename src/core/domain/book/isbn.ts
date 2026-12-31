import { invalidIsbn, InvalidIsbn } from './book-errors'
import { err, ok, Result } from '@/src/core/shared/result'

const ISBN_10 = /^\d{9}[\dX]$/
const ISBN_13 = /^\d{13}$/
const ISBN_13_PREFIX = /^97[89]/

const WRONG_LENGTH = invalidIsbn('The ISBN must have 10 or 13 digits, hyphens and spaces allowed')
const WRONG_PREFIX = invalidIsbn('An ISBN-13 starts with 978 or 979')
const WRONG_CHECK_DIGIT = invalidIsbn('The check digit of the ISBN is wrong')

const digitValue = (character: string): number => (character === 'X' ? 10 : Number(character))

const isbn10Sum = (isbn: string): number =>
    [...isbn].reduce((sum, character, index) => sum + (10 - index) * digitValue(character), 0)

const isbn13Sum = (digits: string): number =>
    [...digits].reduce((sum, character, index) => sum + Number(character) * (index % 2 === 0 ? 1 : 3), 0)

const isbn13CheckDigit = (twelveDigits: string): string => String((10 - (isbn13Sum(twelveDigits) % 10)) % 10)

const fromIsbn10 = (isbn: string): Result<string, InvalidIsbn> => {
    if (isbn10Sum(isbn) % 11 !== 0) return err(WRONG_CHECK_DIGIT)
    const twelveDigits = `978${isbn.slice(0, 9)}`
    return ok(`${twelveDigits}${isbn13CheckDigit(twelveDigits)}`)
}

const fromIsbn13 = (isbn: string): Result<string, InvalidIsbn> => {
    if (!ISBN_13_PREFIX.test(isbn)) return err(WRONG_PREFIX)
    return isbn13Sum(isbn) % 10 === 0 ? ok(isbn) : err(WRONG_CHECK_DIGIT)
}

export const normalizeIsbn = (value: string | null | undefined): Result<string, InvalidIsbn> => {
    const isbn = (value ?? '').replace(/[\s-]/g, '').toUpperCase()
    if (ISBN_10.test(isbn)) return fromIsbn10(isbn)
    if (ISBN_13.test(isbn)) return fromIsbn13(isbn)
    return err(WRONG_LENGTH)
}
