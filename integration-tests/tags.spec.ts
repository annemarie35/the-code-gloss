import { expect, type Page, test } from './support/test'
import {
    clearGloses,
    clearPeople,
    clearQuotes,
    connectionFromEnvironment,
    type E2eGlose,
    type E2ePerson,
    type E2eQuote,
    insertGloses,
    insertPeople,
    insertQuotes
} from './support/prepare-database'

const TDD: E2eGlose = {
    title: 'TDD',
    description: 'Test Driven Development',
    tags: 'Testing, Open source',
    themes: ['TEST', 'CRAFT'],
    createdAt: '2026-11-24T12:00:00.000Z'
}
const MOB_PROGRAMMING: E2eGlose = {
    title: 'Mob programming',
    description: 'Toute une équipe sur le même code',
    tags: 'Testing, Team',
    themes: ['CRAFT'],
    createdAt: '2026-11-25T12:00:00.000Z'
}
const KENT_BECK: E2ePerson = {
    firstName: 'Kent',
    lastName: 'Beck',
    tags: 'Testing, Open Source',
    themes: ['CRAFT'],
    createdAt: '2026-11-26T12:00:00.000Z'
}
const TORVALDS: E2eQuote = {
    text: 'Talk is cheap. Show me the code.',
    author: 'Linus Torvalds',
    tags: 'Open source',
    themes: ['CRAFT'],
    createdAt: '2026-11-27T12:00:00.000Z'
}

test.beforeEach(async () => {
    const connection = connectionFromEnvironment()
    await clearGloses(connection)
    await clearPeople(connection)
    await clearQuotes(connection)
})

const cloud = (page: Page) => page.getByRole('heading', { level: 1 }).locator('..').getByRole('list')

const labels = (page: Page) => cloud(page).getByRole('listitem').locator(':scope > span:first-child')

const label = (page: Page, name: string) =>
    cloud(page)
        .getByRole('listitem')
        .filter({ hasText: `${name} :` })

test('should show the tags and the themes of the gloses, the people and the quotes, with their uses', async ({
    page
}) => {
    await insertGloses(connectionFromEnvironment(), [TDD, MOB_PROGRAMMING])
    await insertPeople(connectionFromEnvironment(), [KENT_BECK])
    await insertQuotes(connectionFromEnvironment(), [TORVALDS])

    await page.goto('/tags')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tags & Thèmes (5)')
    await expect(labels(page)).toHaveText(['CRAFT', 'Open source', 'Team', 'TEST', 'Testing'])
    await expect(label(page, 'Open source')).toHaveText('Open source : 3 utilisations, 1 glose, 1 personne, 1 citation')
    await expect(label(page, 'CRAFT')).toHaveText('CRAFT : thème, 4 utilisations, 2 gloses, 1 personne, 1 citation')
})

test('should show the tags only, then the themes only, with the filter', async ({ page }) => {
    await insertGloses(connectionFromEnvironment(), [TDD])

    await page.goto('/tags')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tags & Thèmes (4)')

    await page.getByRole('radio', { name: 'Tags', exact: true }).check()
    await expect(labels(page)).toHaveText(['Open source', 'Testing'])
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tags (2)')

    await page.getByRole('radio', { name: 'Thèmes', exact: true }).check()
    await expect(labels(page)).toHaveText(['CRAFT', 'TEST'])
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thèmes (2)')
})

test('should say there is no tag yet when nothing is labelled', async ({ page }) => {
    await page.goto('/tags')

    await expect(page.getByText('Aucun tag pour le moment')).toBeVisible()
})

test('should reach the cloud from the menu', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('link', { name: 'Tags', exact: true }).click()

    await expect(page).toHaveURL('/tags')
    await expect(page.getByRole('group', { name: 'Afficher' })).toBeVisible()
})
