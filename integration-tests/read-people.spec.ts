import { expect, type Page, test } from '@playwright/test'
import { clearPeople, connectionFromEnvironment, type E2ePerson, insertPeople } from './support/prepare-database'

const ADA: E2ePerson = {
    firstName: 'Ada',
    lastName: 'Lovelace',
    nickname: 'ada_codes',
    blogUrl: 'https://ada.example.com/',
    linkedinUrl: 'https://linkedin.example.com/in/ada',
    biography: 'Wrote the first published program.',
    yearOfBirth: 1815,
    tags: 'Pioneer, Analytical engine',
    createdAt: '2026-11-24T12:00:00.000Z'
}
const GRACE: E2ePerson = {
    firstName: 'Grace',
    lastName: 'Hopper',
    biography: 'Built the first compiler.',
    tags: 'Compiler',
    createdAt: '2026-10-05T12:00:00.000Z'
}
const PLATO: E2ePerson = { firstName: 'Plato', tags: 'Philosophy', createdAt: '2026-09-15T12:00:00.000Z' }

const PAGE_TITLE = /^People$/
const ERROR_MESSAGE = /Une erreur est survenue/
const LOADING_MESSAGE = 'Chargement des données en cours'

test.beforeEach(async () => {
    await clearPeople(connectionFromEnvironment())
})

const givenPeople = (...people: E2ePerson[]) => insertPeople(connectionFromEnvironment(), people)

const cardNames = (page: Page) => page.getByRole('heading', { level: 2 }).filter({ hasNotText: PAGE_TITLE })

const card = (page: Page, fullName: string) =>
    page.getByRole('heading', { level: 2, name: fullName, exact: true }).locator('..')

test('should display every field of a person', async ({ page }) => {
    await givenPeople(ADA)

    await page.goto('/people')

    const ada = card(page, 'Ada Lovelace')
    await expect(ada.getByText('@ada_codes', { exact: true })).toBeVisible()
    await expect(ada.getByText('Wrote the first published program.')).toBeVisible()
    await expect(ada.getByText('1815', { exact: true })).toBeVisible()
    await expect(ada.getByText('24 novembre 2026')).toBeVisible()
    await expect(ada.getByText('Pioneer', { exact: true })).toBeVisible()
    await expect(ada.getByText('Analytical engine', { exact: true })).toBeVisible()
    await expect(ada.getByRole('link', { name: 'Blog' })).toHaveAttribute('href', 'https://ada.example.com/')
    await expect(ada.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
        'href',
        'https://linkedin.example.com/in/ada'
    )
})

test('should display nothing for the missing fields of a person', async ({ page }) => {
    await givenPeople(PLATO)

    await page.goto('/people')

    const plato = card(page, 'Plato')
    await expect(plato.getByText('Philosophy', { exact: true })).toBeVisible()
    await expect(plato.getByText('15 septembre 2026')).toBeVisible()
    await expect(plato.getByRole('link')).toHaveCount(0)
    await expect(plato.getByText('@')).toHaveCount(0)
    await expect(plato.getByText(/null|undefined/)).toHaveCount(0)
})

test('should display every person, the last created first', async ({ page }) => {
    await givenPeople(GRACE, ADA, PLATO)

    await page.goto('/people')

    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper', 'Plato'])
})

test('should display neither card nor error when there is nobody', async ({ page }) => {
    const peopleLoaded = page.waitForResponse('**/api/people')
    await page.goto('/people')

    expect((await peopleLoaded).status()).toBe(200)
    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(cardNames(page)).toHaveCount(0)
    await expect(page.getByText(ERROR_MESSAGE)).toHaveCount(0)
})

test('should tell that the people cannot be read', async ({ page }) => {
    await page.route('**/api/people', (route) => route.fulfill({ status: 500, json: { error: 'Erreur interne' } }))

    await page.goto('/people')

    await expect(page.getByText(ERROR_MESSAGE)).toBeVisible()
    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(cardNames(page)).toHaveCount(0)
})

test('should display an added person before the others, without reloading the page', async ({ page }) => {
    await givenPeople(ADA)
    await page.goto('/people')
    await expect(cardNames(page)).toHaveText(['Ada Lovelace'])

    await page.getByRole('textbox', { name: 'first name', exact: true }).fill('Grace')
    await page.getByRole('textbox', { name: 'last name', exact: true }).fill('Hopper')
    await page.getByRole('textbox', { name: 'biography', exact: true }).fill('Built the first compiler.')
    await page.getByRole('textbox', { name: 'tags', exact: true }).fill('Compiler')
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click()

    await expect(page.getByText('Grace ajouté(e) avec succès')).toBeVisible()
    await expect(cardNames(page)).toHaveText(['Grace Hopper', 'Ada Lovelace'])
    await expect(card(page, 'Grace Hopper').getByText('Built the first compiler.')).toBeVisible()
})

test('should remove a deleted person only, for good', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    await page.goto('/people')
    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper'])

    const personDeleted = page.waitForResponse((response) => response.request().method() === 'DELETE')
    await page.getByRole('button', { name: 'Supprimer Ada Lovelace' }).click()
    expect((await personDeleted).status()).toBe(200)
    await expect(cardNames(page)).toHaveText(['Grace Hopper'])

    await page.reload()

    await expect(cardNames(page)).toHaveText(['Grace Hopper'])
})

test('should keep a person whose deletion is refused, and tell why', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    await page.route(
        ({ pathname, searchParams }) => pathname === '/api/people' && searchParams.has('id'),
        (route) =>
            route.fulfill({
                status: 403,
                json: { error: 'Le site est en lecture seule pour le moment', code: 'read-only' }
            })
    )
    await page.goto('/people')

    await page.getByRole('button', { name: 'Supprimer Ada Lovelace' }).click()

    await expect(card(page, 'Ada Lovelace').getByText('Le site est en lecture seule pour le moment')).toBeVisible()
    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper'])
})
