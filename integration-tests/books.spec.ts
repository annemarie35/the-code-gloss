import { expect, type Page, test } from './support/test'
import { clearBooks, connectionFromEnvironment } from './support/prepare-database'
import { KNOWN_ISBN, UNAVAILABLE_ISBN } from './support/open-library-server'

test.beforeEach(async () => {
    await clearBooks(connectionFromEnvironment())
})

const lookupForm = (page: Page) => page.getByRole('form', { name: 'Find a book by its ISBN' })
const bookForm = (page: Page) => page.getByRole('form', { name: 'Book details' })
const field = (scope: ReturnType<Page['getByRole']>, name: string) => scope.getByRole('textbox', { name, exact: true })
const card = (page: Page, title: string) =>
    page.getByRole('article').filter({ has: page.getByRole('heading', { level: 2, name: title }) })

const lookUp = async (page: Page, isbn: string) => {
    await field(lookupForm(page), 'ISBN').fill(isbn)
    await lookupForm(page).getByRole('button', { name: 'Look up' }).click()
}

const addManually = async (page: Page, isbn: string, title: string) => {
    await field(bookForm(page), 'ISBN').fill(isbn)
    await field(bookForm(page), 'Title').fill(title)
    await bookForm(page).getByRole('button', { name: 'Add the book' }).click()
}

test('should prefill the form from an ISBN-10, then add the book with the cover copied by the site', async ({
    page
}) => {
    await page.goto('/books')
    await expect(page.getByText('No books yet')).toBeVisible()

    await lookUp(page, '0-321-12521-5')

    await expect(lookupForm(page).getByRole('status')).toHaveText(
        'Found: Domain-Driven Design. Review the fields below, then add the book.'
    )
    await expect(field(bookForm(page), 'Title')).toHaveValue('Domain-Driven Design')
    await expect(field(bookForm(page), 'Title')).toBeFocused()
    await expect(field(bookForm(page), 'ISBN')).toHaveValue(KNOWN_ISBN)
    await expect(field(bookForm(page), 'Authors')).toHaveValue('Eric Evans')
    await expect(field(bookForm(page), 'Year')).toHaveValue('2003')

    await bookForm(page).getByRole('checkbox', { name: 'DDD' }).check()
    await bookForm(page).getByRole('button', { name: 'Add the book' }).click()

    await expect(page.getByText('Book “Domain-Driven Design” added')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Books (1)')
    const ddd = card(page, 'Domain-Driven Design')
    await expect(ddd.getByText('Eric Evans · Addison-Wesley · 2003')).toBeVisible()
    await expect(ddd.getByText(`ISBN ${KNOWN_ISBN} · 529 pages`)).toBeVisible()
    const cover = ddd.locator('img')
    await expect(cover).toHaveAttribute('src', /^\/api\/books\/1\/cover\?v=\d+$/)
    await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await expect(field(bookForm(page), 'Title')).toHaveValue('')
})

test('should leave manual entry open when Open Library does not know the book', async ({ page }) => {
    await page.goto('/books')

    await lookUp(page, '978-0-321-14653-3')

    await expect(lookupForm(page).getByRole('alert')).toHaveText(
        'Open Library does not know the ISBN 9780321146533: fill in the book yourself'
    )
    await addManually(page, '978-0-321-14653-3', 'Test-Driven Development')

    await expect(card(page, 'Test-Driven Development').getByText('ISBN 9780321146533')).toBeVisible()
})

test('should leave manual entry open when Open Library does not answer', async ({ page }) => {
    await page.goto('/books')

    await lookUp(page, UNAVAILABLE_ISBN)

    await expect(lookupForm(page).getByRole('alert')).toHaveText(
        'Open Library does not answer: fill in the book yourself'
    )
})

test('should refuse an ISBN whose check digit is wrong', async ({ page }) => {
    await page.goto('/books')

    await lookUp(page, '9780321125218')

    await expect(lookupForm(page).getByRole('alert')).toHaveText('The check digit of the ISBN is wrong')
})

test('should refuse a second book with the same ISBN, typed in another form', async ({ page }) => {
    await page.goto('/books')
    await addManually(page, KNOWN_ISBN, 'Domain-Driven Design')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Books (1)')

    await addManually(page, '0321125215', 'The blue book')

    await expect(bookForm(page).getByRole('alert')).toHaveText(`A book with the ISBN ${KNOWN_ISBN} already exists`)
    await expect(field(bookForm(page), 'Title')).toHaveValue('The blue book')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Books (1)')
})

test('should edit a book in a dialog, then delete it', async ({ page }) => {
    await page.goto('/books')
    await addManually(page, KNOWN_ISBN, 'Domain-Driven Design')

    await card(page, 'Domain-Driven Design').getByRole('button', { name: /^Edit/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit the book' })
    await expect(field(dialog, 'Title')).toBeFocused()
    await field(dialog, 'Note').fill('The blue book.')
    await dialog.getByRole('button', { name: 'Save' }).click()

    await expect(dialog).toBeHidden()
    await expect(card(page, 'Domain-Driven Design').getByText('The blue book.')).toBeVisible()

    await card(page, 'Domain-Driven Design')
        .getByRole('button', { name: /^Delete/ })
        .click()
    await page.getByRole('button', { name: 'Delete the book “Domain-Driven Design” for good' }).click()

    await expect(page.getByText('No books yet')).toBeVisible()
})
