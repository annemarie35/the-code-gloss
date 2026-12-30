import { expect, type Page, test } from './support/test'
import { clearGloses, connectionFromEnvironment, type E2eGlose, insertGloses } from './support/prepare-database'

const CONWAYS_LAW: E2eGlose = {
    title: "Conway's law",
    description: 'Systems mirror the communication structure of the organisation that designs them.',
    tags: 'Organisation',
    themes: ['ARCHITECTURE'],
    createdAt: '2026-08-20T12:00:00.000Z',
    introductionYear: 1968
}
const DDD: E2eGlose = {
    title: 'Domain-Driven Design (DDD)',
    description: 'Model the software on the language of the business.',
    tags: 'Eric Evans',
    themes: ['DDD'],
    createdAt: '2026-08-21T12:00:00.000Z',
    introductionYear: 2003
}
const TCR: E2eGlose = {
    title: 'TCR (test && commit || revert)',
    description: 'Commit when the tests pass, revert when they fail.',
    tags: 'Kent Beck',
    themes: ['CRAFT', 'TEST'],
    createdAt: '2026-08-22T12:00:00.000Z',
    introductionYear: 2018
}
const OUTSIDE_IN_DIAMOND: E2eGlose = {
    title: 'Outside-in Diamond TDD',
    description: 'Coarse-grained acceptance tests, stubs at the edges.',
    tags: 'Thomas Pierrain',
    themes: ['TEST'],
    createdAt: '2026-08-23T12:00:00.000Z',
    introductionYear: 2021
}
const EVENT_SOURCING: E2eGlose = {
    title: 'Event sourcing',
    description: 'Store the events, rebuild the state from them.',
    tags: 'Persistence',
    themes: ['ARCHITECTURE', 'DDD'],
    createdAt: '2026-08-24T12:00:00.000Z'
}
const YAGNI: E2eGlose = {
    title: "YAGNI (You Aren't Gonna Need It)",
    description: 'Build a feature only when it is needed.',
    tags: 'XP',
    themes: ['CRAFT'],
    createdAt: '2026-08-25T12:00:00.000Z'
}

test.beforeEach(async () => {
    await clearGloses(connectionFromEnvironment())
})

const givenGloses = (...gloses: E2eGlose[]) => insertGloses(connectionFromEnvironment(), gloses)

const timeline = (page: Page) => page.getByRole('region', { name: /^Frise des gloses/ })

const timelineLabels = (page: Page) => timeline(page).getByRole('listitem')

const undatedTitles = (page: Page) => page.getByRole('region', { name: /^Date inconnue/ }).getByRole('listitem')

const label = ({ title, introductionYear }: E2eGlose) => `${introductionYear} ${title}`

const toggleTheme = (page: Page, theme: string) => page.getByRole('button', { name: theme, exact: true }).click()

test('should range the dated gloses on the timeline from the oldest to the most recent', async ({ page }) => {
    await givenGloses(TCR, CONWAYS_LAW, OUTSIDE_IN_DIAMOND, DDD, YAGNI)

    await page.goto('/frise')

    await expect(timeline(page)).toHaveAccessibleName('Frise des gloses, de 1968 à 2021')
    await expect(timelineLabels(page)).toHaveText([
        label(CONWAYS_LAW),
        label(DDD),
        label(TCR),
        label(OUTSIDE_IN_DIAMOND)
    ])
})

test('should list apart the gloses without a year, by title', async ({ page }) => {
    await givenGloses(YAGNI, DDD, EVENT_SOURCING)

    await page.goto('/frise')

    await expect(page.getByRole('heading', { name: 'Date inconnue · 2 gloses' })).toBeVisible()
    await expect(undatedTitles(page)).toHaveText([EVENT_SOURCING.title, YAGNI.title])
})

test('should scroll the timeline with the keyboard alone', async ({ page }) => {
    await givenGloses(CONWAYS_LAW, DDD, TCR, OUTSIDE_IN_DIAMOND)
    await page.goto('/frise')
    await expect(timelineLabels(page)).toHaveCount(4)

    for (let tab = 0; tab < 40; tab++) {
        await page.keyboard.press('Tab')
        if (await timeline(page).evaluate((region) => region === document.activeElement)) break
    }
    await expect(timeline(page)).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')

    await expect.poll(() => timeline(page).evaluate((region) => region.scrollLeft)).toBeGreaterThan(0)
})

test('should keep the gloses of the chosen theme, on the timeline and among the undated ones', async ({ page }) => {
    await givenGloses(CONWAYS_LAW, DDD, TCR, EVENT_SOURCING, YAGNI)
    await page.goto('/frise')
    await expect(timelineLabels(page)).toHaveCount(3)

    await toggleTheme(page, 'DDD')

    await expect(page.getByRole('button', { name: 'DDD', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(timeline(page)).toHaveAccessibleName('Frise des gloses de 2003')
    await expect(timelineLabels(page)).toHaveText([label(DDD)])
    await expect(undatedTitles(page)).toHaveText([EVENT_SOURCING.title])

    await toggleTheme(page, 'DDD')

    await expect(timelineLabels(page)).toHaveText([label(CONWAYS_LAW), label(DDD), label(TCR)])

    await toggleTheme(page, 'OPS')

    await expect(page.getByText('Aucune glose pour ces thèmes')).toBeVisible()
    await expect(timeline(page)).toHaveCount(0)
})

test('should tell that there is no glose yet, with no timeline', async ({ page }) => {
    const glosesLoaded = page.waitForResponse('**/api/gloses')
    await page.goto('/frise')

    expect((await glosesLoaded).status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'Timeline' })).toBeVisible()
    await expect(page.getByText('Aucune glose pour le moment')).toBeVisible()
    await expect(timeline(page)).toHaveCount(0)
    await expect(page.getByText('Aucune glose datée à placer sur la frise.')).toHaveCount(0)
})

test('should take the keyboard focus only when the timeline has something to scroll', async ({ page }) => {
    await givenGloses(CONWAYS_LAW, DDD, OUTSIDE_IN_DIAMOND)
    await page.goto('/frise')
    await expect(timeline(page)).toHaveAttribute('tabindex', '0')

    await toggleTheme(page, 'DDD')

    await expect(timelineLabels(page)).toHaveText([label(DDD)])
    await expect(timeline(page)).not.toHaveAttribute('tabindex')
})

test('should reach the timeline from the navbar', async ({ page }) => {
    await givenGloses(DDD)
    await page.goto('/')

    await page.getByRole('link', { name: 'Timeline' }).click()

    await expect(page).toHaveURL(/\/frise$/)
    await expect(timelineLabels(page)).toHaveText([label(DDD)])
})
