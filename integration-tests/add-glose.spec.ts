import { expect, type Page, test } from './support/test'
import { clearGloses, connectionFromEnvironment } from './support/prepare-database'

const PAGE_TITLES = /^(✨ Make your code knowledge shine ✨|Flux RSS)$/

test.beforeEach(async () => {
    await clearGloses(connectionFromEnvironment())
})

const cardTitles = (page: Page) => page.getByRole('heading', { level: 2 }).filter({ hasNotText: PAGE_TITLES })

const addGlose = async (page: Page, title: string) => {
    await page.getByRole('textbox', { name: 'title' }).fill(title)
    await page.getByRole('textbox', { name: 'description' }).fill('Store every change of state as an event.')
    await page.getByRole('textbox', { name: 'tags' }).fill('DDD')
    await page.getByRole('combobox', { name: 'theme' }).selectOption('CRAFT')
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
}

const reloadAndWaitForGloses = async (page: Page) => {
    const glosesLoaded = page.waitForResponse('**/api/gloses')
    await page.reload()
    expect((await glosesLoaded).status()).toBe(200)
}

test('should add a glose with its title trimmed of its surrounding spaces', async ({ page }) => {
    await page.goto('/')

    await addGlose(page, '   Event sourcing   ')

    await expect(page.getByText(/^Nouveau terme .* ajouté avec succès$/)).toHaveJSProperty(
        'textContent',
        'Nouveau terme Event sourcing ajouté avec succès'
    )
    await reloadAndWaitForGloses(page)
    await expect(cardTitles(page)).toHaveCount(1)
    await expect(cardTitles(page)).toHaveJSProperty('textContent', 'Event sourcing')
})

test('should refuse a title of 101 characters and record nothing', async ({ page }) => {
    await page.goto('/')

    await addGlose(page, 'a'.repeat(101))

    await expect(page.getByText('Le titre ne doit pas dépasser 100 caractères')).toBeVisible()
    await reloadAndWaitForGloses(page)
    await expect(cardTitles(page)).toHaveCount(0)
})

test('should accept a title of 100 emojis and read it back unchanged', async ({ page }) => {
    const title = '🦄'.repeat(100)
    await page.goto('/')

    await addGlose(page, title)

    await expect(page.getByText(`Nouveau terme ${title} ajouté avec succès`, { exact: true })).toBeVisible()
    await reloadAndWaitForGloses(page)
    await expect(cardTitles(page)).toHaveText([title])
})

test('should refuse a glose sent from another origin and record nothing', async ({ page, request }) => {
    const response = await request.post('/api/gloses', {
        headers: { Origin: 'http://evil.example' },
        data: { title: 'Cross-site glose', description: 'Sent from another site.', tags: 'CSRF', themes: ['CRAFT'] }
    })

    expect(response.status()).toBe(403)
    expect(await response.json()).toEqual({ error: 'Forbidden' })
    const glosesLoaded = page.waitForResponse('**/api/gloses')
    await page.goto('/')
    expect((await glosesLoaded).status()).toBe(200)
    await expect(cardTitles(page)).toHaveCount(0)
})
