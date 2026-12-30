import { expect, type Page, test } from './support/test'
import { clearGloses, connectionFromEnvironment, type E2eGlose, insertGloses } from './support/prepare-database'

const TDD: E2eGlose = {
    title: 'TDD',
    description: 'Write a failing test first.',
    tags: 'Kent Beck, Red green refactor',
    themes: ['CRAFT', 'TEST'],
    createdAt: '2026-11-24T12:00:00.000Z'
}
const MECHANICAL_SYMPATHY: E2eGlose = {
    title: 'Mechanical sympathy',
    description: 'Write code that works with the hardware.',
    tags: 'Martin Thompson',
    themes: ['SOFTWARE_ENGINEERING'],
    createdAt: '2026-10-05T12:00:00.000Z'
}
const BLUE_GREEN: E2eGlose = {
    title: 'Blue-green deployment',
    description: 'Switch the traffic between two environments.',
    tags: 'Release',
    themes: ['OPS'],
    createdAt: '2026-09-15T12:00:00.000Z'
}
const CONWAYS_LAW: E2eGlose = {
    title: "Conway's law",
    description: 'Systems mirror the communication structure of the organisation that designs them.',
    tags: 'Organisation',
    themes: ['ARCHITECTURE'],
    createdAt: '2026-08-20T12:00:00.000Z',
    introductionYear: 1968
}

const PAGE_TITLES = /^(✨ Make your code knowledge shine ✨|Flux RSS)$/
const ERROR_MESSAGE = 'Une erreur est survenue en récupérant la liste des gloses'
const LOADING_MESSAGE = 'Chargement des données en cours'
const EMPTY_MESSAGE = 'Aucune glose pour le moment'
const NO_GLOSE_FOR_THEMES = 'Aucune glose pour ces thèmes'

const blockHeightShare = async (page: Page, title: ReturnType<Page['getByRole']>) => {
    const box = await title.locator('..').boundingBox()
    const viewport = page.viewportSize()
    return (box?.height ?? 0) / (viewport?.height ?? 1)
}

test.beforeEach(async () => {
    await clearGloses(connectionFromEnvironment())
})

const givenGloses = (...gloses: E2eGlose[]) => insertGloses(connectionFromEnvironment(), gloses)

const cardTitles = (page: Page) => page.getByRole('heading', { level: 2 }).filter({ hasNotText: PAGE_TITLES })

const card = (page: Page, { title }: E2eGlose) =>
    page.getByRole('heading', { level: 2, name: title, exact: true }).locator('..')

const toggleTheme = (page: Page, theme: string) => page.getByRole('button', { name: theme, exact: true }).click()

const gridTitle = (page: Page) => page.getByRole('heading', { level: 1, name: /^Gloses Terms/ })

test('should display every glose on the home page', async ({ page }) => {
    await givenGloses(TDD, MECHANICAL_SYMPATHY)

    await page.goto('/')

    await expect(cardTitles(page)).toHaveText([TDD.title, MECHANICAL_SYMPATHY.title])

    const tdd = card(page, TDD)
    await expect(tdd.getByText(TDD.description)).toBeVisible()
    await expect(tdd.getByText('24 novembre 2026')).toBeVisible()
    await expect(tdd.getByText('Kent Beck', { exact: true })).toBeVisible()
    await expect(tdd.getByText('Red green refactor', { exact: true })).toBeVisible()
    await expect(tdd.getByText('CRAFT', { exact: true })).toBeVisible()
    await expect(tdd.getByText('TEST', { exact: true })).toBeVisible()

    const mechanicalSympathy = card(page, MECHANICAL_SYMPATHY)
    await expect(mechanicalSympathy.getByText(MECHANICAL_SYMPATHY.description)).toBeVisible()
    await expect(mechanicalSympathy.getByText('05 octobre 2026')).toBeVisible()
    await expect(mechanicalSympathy.getByText('Martin Thompson', { exact: true })).toBeVisible()
    await expect(mechanicalSympathy.getByText('SOFTWARE ENGINEERING', { exact: true })).toBeVisible()
})

test('should still display every glose after adding one and reloading the page', async ({ page }) => {
    await givenGloses(TDD, MECHANICAL_SYMPATHY)
    await page.goto('/')
    await expect(cardTitles(page)).toHaveText([TDD.title, MECHANICAL_SYMPATHY.title])

    await page.getByRole('textbox', { name: 'title' }).fill(BLUE_GREEN.title)
    await page.getByRole('textbox', { name: 'description' }).fill(BLUE_GREEN.description)
    await page.getByRole('textbox', { name: 'tags' }).fill(BLUE_GREEN.tags)
    await page.getByRole('combobox', { name: 'theme' }).selectOption('OPS')
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
    await expect(page.getByText(`Nouveau terme ${BLUE_GREEN.title} ajouté avec succès`)).toBeVisible()

    await page.reload()

    await expect(cardTitles(page)).toHaveText([TDD.title, MECHANICAL_SYMPATHY.title, BLUE_GREEN.title])
    await expect(card(page, BLUE_GREEN).getByText(BLUE_GREEN.description)).toBeVisible()
})

test('should display the introduction year of a glose, and no year for a glose without one', async ({ page }) => {
    await givenGloses(CONWAYS_LAW, TDD)

    await page.goto('/')

    const conwaysLaw = card(page, CONWAYS_LAW)
    await expect(conwaysLaw.getByRole('term')).toHaveText('Introduit en')
    await expect(conwaysLaw.getByRole('definition')).toHaveText('1968')
    await expect(card(page, TDD).getByText(TDD.description)).toBeVisible()
    await expect(card(page, TDD).getByRole('term')).toHaveCount(0)
})

test('should add a glose with its introduction year', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('textbox', { name: 'title' }).fill(CONWAYS_LAW.title)
    await page.getByRole('textbox', { name: 'description' }).fill(CONWAYS_LAW.description)
    await page.getByRole('textbox', { name: 'tags' }).fill(CONWAYS_LAW.tags)
    await page.getByRole('combobox', { name: 'theme' }).selectOption('ARCHITECTURE')
    await page.getByRole('textbox', { name: 'Introduction year' }).fill('1968')
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
    await expect(page.getByText(`Nouveau terme ${CONWAYS_LAW.title} ajouté avec succès`)).toBeVisible()

    await page.reload()

    await expect(card(page, CONWAYS_LAW).getByRole('definition')).toHaveText('1968')
})

test('should filter the gloses by theme, with the number of gloses shown in the title', async ({ page }) => {
    await givenGloses(TDD, MECHANICAL_SYMPATHY, BLUE_GREEN)
    await page.goto('/')
    await expect(cardTitles(page)).toHaveCount(3)
    await expect(gridTitle(page)).toHaveText('Gloses Terms (3)')

    await toggleTheme(page, 'CRAFT')
    await expect(cardTitles(page)).toHaveText([TDD.title])
    await expect(gridTitle(page)).toHaveText('Gloses Terms (1)')

    await toggleTheme(page, 'OPS')
    await expect(cardTitles(page)).toHaveText([TDD.title, BLUE_GREEN.title])
    await expect(gridTitle(page)).toHaveText('Gloses Terms (2)')

    await toggleTheme(page, 'CRAFT')
    await toggleTheme(page, 'OPS')
    await expect(cardTitles(page)).toHaveText([TDD.title, MECHANICAL_SYMPATHY.title, BLUE_GREEN.title])
    await expect(gridTitle(page)).toHaveText('Gloses Terms (3)')

    await toggleTheme(page, 'AGILE')
    await expect(cardTitles(page)).toHaveCount(0)
    await expect(gridTitle(page)).toHaveText('Gloses Terms')
    await expect(page.getByText(NO_GLOSE_FOR_THEMES)).toBeVisible()
    await expect(page.getByText(EMPTY_MESSAGE)).toHaveCount(0)
})

test('should tell that there is no glose yet, with neither card nor error', async ({ page }) => {
    const glosesLoaded = page.waitForResponse('**/api/gloses')
    await page.goto('/')

    expect((await glosesLoaded).status()).toBe(200)
    await expect(gridTitle(page)).toHaveText('Gloses Terms')
    await expect(page.getByText(EMPTY_MESSAGE)).toBeVisible()
    expect(await blockHeightShare(page, gridTitle(page))).toBeLessThan(0.5)
    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(cardTitles(page)).toHaveCount(0)
    await expect(page.getByText(ERROR_MESSAGE)).toHaveCount(0)
})

test('should tell that the gloses cannot be read', async ({ page }) => {
    await page.route('**/api/gloses', (route) => route.fulfill({ status: 500, json: { error: 'Erreur interne' } }))

    await page.goto('/')

    await expect(page.getByText(ERROR_MESSAGE)).toBeVisible()
    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(cardTitles(page)).toHaveCount(0)
    await expect(page.getByText(EMPTY_MESSAGE)).toHaveCount(0)
    await expect(gridTitle(page)).toHaveCount(0)
})

test('should list the gloses on the RSS page, with a link to the feed', async ({ page }) => {
    await givenGloses(TDD, MECHANICAL_SYMPATHY)

    await page.goto('/rss')

    await expect(cardTitles(page)).toHaveText([TDD.title, MECHANICAL_SYMPATHY.title])
    await expect(card(page, TDD).getByText(TDD.description)).toBeVisible()
    await expect(card(page, TDD).getByText('24/11/2026')).toBeVisible()
    await expect(card(page, MECHANICAL_SYMPATHY).getByText(MECHANICAL_SYMPATHY.description)).toBeVisible()
    await expect(card(page, MECHANICAL_SYMPATHY).getByText('05/10/2026')).toBeVisible()
    await expect(page.getByRole('link', { name: "S'abonner au flux RSS" })).toHaveAttribute('href', '/api/rss')
})

test('should serve the gloses as an RSS feed', async ({ page, request }) => {
    await givenGloses(TDD, MECHANICAL_SYMPATHY)

    const response = await request.get('/api/rss')

    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('application/rss+xml; charset=utf-8')
    const feed = await page.evaluate(
        (xml) => {
            const document = new DOMParser().parseFromString(xml, 'application/xml')
            const textOf = (parent: ParentNode, selector: string) => parent.querySelector(selector)?.textContent
            return {
                title: textOf(document, 'channel > title'),
                items: [...document.querySelectorAll('channel > item')].map((item) => ({
                    title: textOf(item, 'title'),
                    description: textOf(item, 'description'),
                    category: textOf(item, 'category'),
                    pubDate: textOf(item, 'pubDate')
                }))
            }
        },
        await response.text()
    )
    expect(feed).toEqual({
        title: 'Code Gloss',
        items: [
            {
                title: TDD.title,
                description: TDD.description,
                category: TDD.tags,
                pubDate: 'Tue, 24 Nov 2026 12:00:00 GMT'
            },
            {
                title: MECHANICAL_SYMPATHY.title,
                description: MECHANICAL_SYMPATHY.description,
                category: MECHANICAL_SYMPATHY.tags,
                pubDate: 'Mon, 05 Oct 2026 12:00:00 GMT'
            }
        ]
    })
})
