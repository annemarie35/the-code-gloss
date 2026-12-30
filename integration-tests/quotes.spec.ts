import { expect, type Page, test } from './support/test'
import { clearQuotes, connectionFromEnvironment, type E2eQuote, insertQuotes } from './support/prepare-database'

const RITCHIE: E2eQuote = {
    text: 'The only way to learn a new programming language is by writing programs in it.',
    author: 'Dennis Ritchie',
    source: 'The C Programming Language',
    year: 1978,
    createdAt: '2026-11-24T12:00:00.000Z'
}
const KNUTH: E2eQuote = {
    text: 'Premature optimization is the root of all evil.',
    author: 'Donald Knuth',
    year: 1974,
    tags: 'Performance',
    themes: ['CRAFT'],
    createdAt: '2026-10-05T12:00:00.000Z'
}
const TORVALDS: E2eQuote = {
    text: 'Talk is cheap. Show me the code.',
    author: 'Linus Torvalds',
    createdAt: '2026-09-15T12:00:00.000Z'
}

const LOADING_MESSAGE = 'Chargement des données en cours'
const EMPTY_MESSAGE = 'Aucune citation pour le moment'

test.beforeEach(async () => {
    await clearQuotes(connectionFromEnvironment())
})

const givenQuotes = (...quotes: E2eQuote[]) => insertQuotes(connectionFromEnvironment(), quotes)

const quoteTexts = (page: Page) => page.getByRole('article').locator('blockquote')

const quote = (page: Page, author: string) => page.getByRole('article').filter({ hasText: `— ${author}` })

const field = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })

const submitForm = (page: Page) => page.getByRole('button', { name: 'Ajouter', exact: true }).click()

test('should display the source and the year of a quote, and nothing for the missing ones', async ({ page }) => {
    await givenQuotes(RITCHIE, KNUTH, TORVALDS)

    await page.goto('/quotes')

    const ritchie = quote(page, 'Dennis Ritchie')
    await expect(ritchie.locator('blockquote')).toHaveText(`« ${RITCHIE.text} »`)
    await expect(ritchie.locator('cite')).toHaveText('The C Programming Language')
    await expect(ritchie.locator('time')).toHaveText('1978')
    await expect(ritchie.locator('time')).toHaveAttribute('datetime', '1978')

    const knuth = quote(page, 'Donald Knuth')
    await expect(knuth.locator('cite')).toHaveCount(0)
    await expect(knuth.locator('time')).toHaveText('1974')

    const torvalds = quote(page, 'Linus Torvalds')
    await expect(torvalds.locator('cite')).toHaveCount(0)
    await expect(torvalds.locator('time')).toHaveCount(0)
    await expect(torvalds.locator('figcaption')).toHaveText('— Linus Torvalds')
    await expect(torvalds.getByText(/null|undefined|NaN/)).toHaveCount(0)
})

test('should keep the line breaks of a quote on screen', async ({ page }) => {
    await givenQuotes({ ...TORVALDS, text: 'First line.\nSecond line.' })

    await page.goto('/quotes')

    await expect(quote(page, 'Linus Torvalds').locator('blockquote')).toHaveJSProperty(
        'innerText',
        '« First line.\nSecond line. »'
    )
})

test('should display every quote, the last created first', async ({ page }) => {
    await givenQuotes(KNUTH, TORVALDS, RITCHIE)

    await page.goto('/quotes')

    await expect(quoteTexts(page)).toHaveText([`« ${RITCHIE.text} »`, `« ${KNUTH.text} »`, `« ${TORVALDS.text} »`])
    await expect(page.getByRole('heading', { level: 1, name: /^Quotes/ })).toHaveText('Quotes (3)')
})

test('should display three quotes a row on a wide screen, and one a row on a phone', async ({ page }) => {
    const HOPPER: E2eQuote = {
        text: 'The most dangerous phrase in the language is: we have always done it this way.',
        author: 'Grace Hopper',
        createdAt: '2026-08-01T12:00:00.000Z'
    }
    await givenQuotes(RITCHIE, KNUTH, TORVALDS, HOPPER)
    const rowTops = async () => {
        const articles = await page.getByRole('article').all()
        return Promise.all(articles.map(async (article) => Math.round((await article.boundingBox())?.y ?? -1)))
    }

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/quotes')
    await expect(page.getByRole('article')).toHaveCount(4)

    const [first, second, third, fourth] = await rowTops()
    expect([second, third]).toEqual([first, first])
    expect(fourth).toBeGreaterThan(first)

    await page.setViewportSize({ width: 375, height: 800 })

    await expect.poll(async () => new Set(await rowTops()).size).toBe(4)
})

test('should tell that there is no quote yet', async ({ page }) => {
    const quotesLoaded = page.waitForResponse('**/api/quotes')
    await page.goto('/quotes')

    expect((await quotesLoaded).status()).toBe(200)
    await expect(page.getByText(EMPTY_MESSAGE)).toBeVisible()
    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(page.getByRole('article')).toHaveCount(0)
})

test('should display a quote added with its text and author only before the others, and keep it', async ({ page }) => {
    await givenQuotes(RITCHIE)
    await page.goto('/quotes')
    await expect(quoteTexts(page)).toHaveCount(1)

    await field(page, 'Texte').fill(TORVALDS.text)
    await field(page, 'Auteur').fill(TORVALDS.author)
    await submitForm(page)

    await expect(page.getByText('Citation de Linus Torvalds ajoutée avec succès')).toBeVisible()
    await expect(quoteTexts(page)).toHaveText([`« ${TORVALDS.text} »`, `« ${RITCHIE.text} »`])

    await page.reload()

    const torvalds = quote(page, 'Linus Torvalds')
    await expect(torvalds.locator('blockquote')).toHaveText(`« ${TORVALDS.text} »`)
    await expect(torvalds.locator('cite')).toHaveCount(0)
    await expect(torvalds.locator('time')).toHaveCount(0)
})

test('should keep the source and the year of an added quote', async ({ page }) => {
    await page.goto('/quotes')

    await field(page, 'Texte').fill(RITCHIE.text)
    await field(page, 'Auteur').fill(RITCHIE.author)
    await field(page, 'Source').fill('The C Programming Language')
    await field(page, 'Année').fill('1978')
    await submitForm(page)
    await expect(page.getByText('Citation de Dennis Ritchie ajoutée avec succès')).toBeVisible()

    await page.reload()

    const ritchie = quote(page, 'Dennis Ritchie')
    await expect(ritchie.locator('cite')).toHaveText('The C Programming Language')
    await expect(ritchie.locator('time')).toHaveText('1978')
})

test('should keep the tags and the themes of an added quote, and filter the quotes by theme', async ({ page }) => {
    await givenQuotes(KNUTH)
    await page.goto('/quotes')
    await expect(quoteTexts(page)).toHaveCount(1)

    await field(page, 'Texte').fill(RITCHIE.text)
    await field(page, 'Auteur').fill(RITCHIE.author)
    await field(page, 'Tags').fill('C, Langage')
    const themes = page.getByRole('group', { name: 'Thèmes' })
    await themes.getByRole('checkbox', { name: 'COMPUTER SCIENCE', exact: true }).check()
    await themes.getByRole('checkbox', { name: 'TEST', exact: true }).check()
    await submitForm(page)
    await expect(page.getByText('Citation de Dennis Ritchie ajoutée avec succès')).toBeVisible()

    await page.reload()

    const ritchie = quote(page, 'Dennis Ritchie')
    await expect(ritchie.getByRole('list', { name: 'Tags' }).getByRole('listitem')).toHaveText(['C', 'Langage'])
    await expect(ritchie.getByRole('list', { name: 'Thèmes' }).getByRole('listitem')).toHaveText([
        'TEST',
        'COMPUTER SCIENCE'
    ])

    await page.getByRole('button', { name: 'CRAFT', exact: true }).click()
    await expect(quoteTexts(page)).toHaveText([`« ${KNUTH.text} »`])

    await page.getByRole('button', { name: 'TEST', exact: true }).click()
    await expect(quoteTexts(page)).toHaveText([`« ${RITCHIE.text} »`, `« ${KNUTH.text} »`])

    await page.getByRole('button', { name: 'CRAFT', exact: true }).click()
    await expect(quoteTexts(page)).toHaveText([`« ${RITCHIE.text} »`])
})

test('should tell why a quote made of spaces is refused, and keep what was typed', async ({ page }) => {
    await page.goto('/quotes')

    await field(page, 'Texte').fill('   ')
    await field(page, 'Auteur').fill('Linus Torvalds')
    await submitForm(page)

    await expect(page.getByTestId('quotes-form').getByRole('alert')).toHaveText('Le texte est obligatoire')
    await expect(page.getByText(/avec succès/)).toHaveCount(0)
    await expect(field(page, 'Auteur')).toHaveValue('Linus Torvalds')

    await page.reload()

    await expect(page.getByText(EMPTY_MESSAGE)).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(0)
})

const TORVALDS_NAME = `la citation de Linus Torvalds « ${TORVALDS.text} »`

test('should remove a deleted quote only, for good, once the deletion is confirmed', async ({ page }) => {
    await givenQuotes(RITCHIE, TORVALDS)
    await page.goto('/quotes')
    await expect(quoteTexts(page)).toHaveCount(2)

    await page.getByRole('button', { name: `Supprimer ${TORVALDS_NAME}`, exact: true }).click()
    await expect(page.getByRole('dialog', { name: `Supprimer ${TORVALDS_NAME} ?` })).toBeVisible()
    const quoteDeleted = page.waitForResponse((response) => response.request().method() === 'DELETE')
    await page.getByRole('button', { name: `Supprimer définitivement ${TORVALDS_NAME}`, exact: true }).click()
    expect((await quoteDeleted).status()).toBe(200)

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(quoteTexts(page)).toHaveText([`« ${RITCHIE.text} »`])
    await expect(page.getByRole('heading', { level: 1, name: /^Quotes/ })).toBeFocused()

    await page.reload()

    await expect(quoteTexts(page)).toHaveText([`« ${RITCHIE.text} »`])
})
