import { expect, type Page, test } from './support/test'
import { clearFood, connectionFromEnvironment, type E2eFoodItem, insertFood } from './support/prepare-database'
import { FEED_SERVER_PORT } from './support/feed-server'

const THUMBNAIL_URL = `http://127.0.0.1:${FEED_SERVER_PORT}/thumbnail.png`
const SVG_URL = `http://127.0.0.1:${FEED_SERVER_PORT}/drawing.svg`

const IS_TDD_DEAD: E2eFoodItem = {
    title: 'Is TDD dead?',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    mediaType: 'VIDEO',
    author: 'Martin Fowler',
    description: 'Une série de conversations sur la place du TDD.',
    tags: 'TDD, Design',
    themes: ['TEST'],
    createdAt: '2026-12-28T10:00:00.000Z'
}
const TAR_PIT: E2eFoodItem = {
    title: 'Out of the Tar Pit',
    url: 'https://curtclifton.net/papers/MoseleyMarks06a.pdf',
    mediaType: 'ARTICLE',
    themes: ['DESIGN'],
    createdAt: '2026-12-29T10:00:00.000Z'
}

test.beforeEach(async () => {
    await clearFood(connectionFromEnvironment())
})

const givenFood = (...food: E2eFoodItem[]) => insertFood(connectionFromEnvironment(), food)

const card = (page: Page, title: string) =>
    page.getByRole('article').filter({ has: page.getByRole('heading', { level: 2, name: title }) })

const cardTitles = (page: Page) => page.getByRole('article').getByRole('heading', { level: 2 })

const addForm = (page: Page) => page.getByRole('form', { name: 'Add a link' })

const field = (scope: ReturnType<Page['getByRole']>, name: string) => scope.getByRole('textbox', { name, exact: true })

test('should list the links, the last added first, each one titled by a link to its content', async ({ page }) => {
    await givenFood(IS_TDD_DEAD, TAR_PIT)

    await page.goto('/food')

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Food (2)')
    await expect(cardTitles(page)).toHaveText(['Out of the Tar Pit', 'Is TDD dead?'])
    const tdd = card(page, 'Is TDD dead?')
    await expect(tdd.getByRole('link', { name: 'Is TDD dead?' })).toHaveAttribute('href', IS_TDD_DEAD.url)
    await expect(tdd.getByText('Video · Martin Fowler')).toBeVisible()
    await expect(tdd.getByText('Ajouté le 28 décembre 2026')).toBeVisible()
    await expect(tdd.getByRole('img')).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Food' })).toHaveAttribute(
        'aria-current',
        'page'
    )
})

test('should bring the add form into view from the Add a link button', async ({ page }) => {
    await givenFood(IS_TDD_DEAD)
    await page.goto('/food')

    await page.getByRole('link', { name: 'Add a link' }).click()

    await expect(page).toHaveURL(/\/food#add-food$/)
    await expect(addForm(page)).toBeInViewport()
})

test('should add a link with a thumbnail copied by the site', async ({ page }) => {
    await page.goto('/food')
    await expect(page.getByText('No food for now')).toBeVisible()
    const form = addForm(page)

    await field(form, 'Title').fill('Simple Made Easy')
    await field(form, 'Link').fill('https://www.infoq.com/presentations/Simple-Made-Easy/')
    await field(form, 'Author').fill('Rich Hickey')
    await form.getByRole('radio', { name: 'Video' }).check()
    await form.getByRole('checkbox', { name: 'DESIGN' }).check()
    await field(form, 'Thumbnail address').fill(THUMBNAIL_URL)
    await form.getByRole('button', { name: 'Add' }).click()

    await expect(form.getByRole('status')).toHaveText('Lien « Simple Made Easy » ajouté avec succès')
    await expect(field(form, 'Title')).toHaveValue('')
    const added = card(page, 'Simple Made Easy')
    await expect(added.getByText('Video · Rich Hickey')).toBeVisible()
    const thumbnail = added.locator('img')
    await expect(thumbnail).toHaveAttribute('alt', '')
    await expect(thumbnail).toHaveAttribute('src', /^\/api\/food\/1\/thumbnail\?v=\d+$/)
    await expect.poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(64)
})

test('should serve a thumbnail as an image that the browser can neither sniff nor run', async ({ page, request }) => {
    await page.goto('/food')
    const form = addForm(page)
    await field(form, 'Title').fill('Simple Made Easy')
    await field(form, 'Link').fill('https://www.infoq.com/presentations/Simple-Made-Easy/')
    await field(form, 'Thumbnail address').fill(THUMBNAIL_URL)
    await form.getByRole('button', { name: 'Add' }).click()
    const src = await card(page, 'Simple Made Easy').locator('img').getAttribute('src')

    const response = await request.get(src ?? '')

    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('image/png')
    expect(response.headers()['x-content-type-options']).toBe('nosniff')
    expect(response.headers()['content-security-policy']).toContain("default-src 'none'")
})

test('should refuse an SVG thumbnail in an alert, and keep what was typed', async ({ page }) => {
    await page.goto('/food')
    const form = addForm(page)
    await field(form, 'Title').fill('Simple Made Easy')
    await field(form, 'Link').fill('https://www.infoq.com/presentations/Simple-Made-Easy/')
    await field(form, 'Thumbnail address').fill(SVG_URL)

    await form.getByRole('button', { name: 'Add' }).click()

    await expect(form.getByRole('alert')).toHaveText("La miniature n'est pas une image PNG, JPEG, WebP ou GIF")
    await expect(field(form, 'Title')).toHaveValue('Simple Made Easy')
    await expect(field(form, 'Thumbnail address')).toHaveValue(SVG_URL)
    await expect(page.getByRole('article')).toHaveCount(0)
})

test('should flag a link that is no address once left, and name its error', async ({ page }) => {
    await page.goto('/food')
    const link = field(addForm(page), 'Link')

    await link.fill('martinfowler.com')
    await expect(link).toHaveAttribute('aria-invalid', 'false')
    await link.press('Tab')

    await expect(link).toHaveAttribute('aria-invalid', 'true')
    await expect(addForm(page).getByText(/^Error: the link is required/)).toBeVisible()
    await expect(link).toHaveAccessibleDescription(/Error: the link is required/)

    await link.fill('https://martinfowler.com/')

    await expect(link).toHaveAttribute('aria-invalid', 'false')
    await expect(addForm(page).getByText(/^Error: the link is required/)).toBeHidden()
})

test('should keep Add disabled until the title and the link are filled', async ({ page }) => {
    await page.goto('/food')
    const form = addForm(page)
    const add = form.getByRole('button', { name: 'Add' })

    await expect(add).toBeDisabled()
    await field(form, 'Title').fill('Simple Made Easy')
    await expect(add).toBeDisabled()
    await field(form, 'Link').fill('https://www.infoq.com/presentations/Simple-Made-Easy/')

    await expect(add).toBeEnabled()
})

test('should flag a link that is no address when the form is sent, and focus it', async ({ page }) => {
    await page.goto('/food')
    const form = addForm(page)
    await field(form, 'Title').fill('Simple Made Easy')
    await field(form, 'Link').fill('infoq.com')

    await form.getByRole('button', { name: 'Add' }).click()

    await expect(field(form, 'Link')).toBeFocused()
    await expect(field(form, 'Link')).toHaveAttribute('aria-invalid', 'true')
    await expect(field(form, 'Title')).toHaveAttribute('aria-invalid', 'false')
    await expect(page.getByRole('article')).toHaveCount(0)
})

test('should filter the links by media type and by theme, and announce how many are shown', async ({ page }) => {
    await givenFood(IS_TDD_DEAD, TAR_PIT)
    await page.goto('/food')
    await expect(cardTitles(page)).toHaveCount(2)

    await page.getByRole('group', { name: 'Media type' }).first().getByRole('radio', { name: 'Article' }).check()

    await expect(cardTitles(page)).toHaveText(['Out of the Tar Pit'])
    await expect(page.getByRole('status').filter({ hasText: 'affiché' })).toHaveText('1 lien affiché')

    await page.getByRole('button', { name: 'TEST' }).click()

    await expect(page.getByText('Aucun lien pour ces filtres')).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'affiché' })).toHaveText('Aucun lien affiché')
})

test.describe('the edit dialog', () => {
    test.beforeEach(async ({ page }) => {
        await givenFood(IS_TDD_DEAD)
        await page.goto('/food')
        const form = addForm(page)
        await field(form, 'Title').fill('Simple Made Easy')
        await field(form, 'Link').fill('https://www.infoq.com/presentations/Simple-Made-Easy/')
        await field(form, 'Thumbnail address').fill(THUMBNAIL_URL)
        await form.getByRole('button', { name: 'Add' }).click()
        await expect(card(page, 'Simple Made Easy').locator('img')).toHaveCount(1)
    })

    const openEdit = async (page: Page, title: string) => {
        await page.getByRole('button', { name: `Modifier le lien « ${title} »` }).click()
        return page.getByRole('dialog', { name: 'Edit the link' })
    }

    test('should open on the title of the link, and save the changes', async ({ page }) => {
        const dialog = await openEdit(page, 'Is TDD dead?')

        await expect(field(dialog, 'Title')).toBeFocused()
        await expect(field(dialog, 'Title')).toHaveValue('Is TDD dead?')
        await expect(dialog.getByRole('radio', { name: 'Video' })).toBeChecked()
        await field(dialog, 'Title').fill('TDD is dead. Long live testing.')
        await dialog.getByRole('radio', { name: 'Article' }).check()
        await dialog.getByRole('button', { name: 'Save' }).click()

        await expect(dialog).toBeHidden()
        const revised = card(page, 'TDD is dead. Long live testing.')
        await expect(revised.getByText(/^Article · Martin Fowler$/)).toBeVisible()
        await expect(revised.getByText(/Ajouté le 28 décembre 2026, modifié le/)).toBeVisible()
        await expect(page.getByRole('status').filter({ hasText: 'modifié avec succès' })).toHaveText(
            'Lien « TDD is dead. Long live testing. » modifié avec succès'
        )
    })

    test('should keep the thumbnail when its address stays empty, and remove it when asked', async ({ page }) => {
        let dialog = await openEdit(page, 'Simple Made Easy')
        await field(dialog, 'Author').fill('Rich Hickey')
        await dialog.getByRole('button', { name: 'Save' }).click()
        await expect(dialog).toBeHidden()
        await expect(card(page, 'Simple Made Easy').getByText('Rich Hickey', { exact: false })).toBeVisible()
        await expect(card(page, 'Simple Made Easy').locator('img')).toHaveCount(1)

        dialog = await openEdit(page, 'Simple Made Easy')
        await dialog.getByRole('checkbox', { name: 'Remove the thumbnail' }).check()
        await dialog.getByRole('button', { name: 'Save' }).click()

        await expect(dialog).toBeHidden()
        await expect(card(page, 'Simple Made Easy').locator('img')).toHaveCount(0)
        await expect(card(page, 'Simple Made Easy').getByTestId('thumbnail-placeholder')).toHaveCount(1)
    })

    test('should close on Escape without saving, and give the focus back to its button', async ({ page }) => {
        const dialog = await openEdit(page, 'Is TDD dead?')
        await field(dialog, 'Title').fill('Brouillon')

        await page.keyboard.press('Escape')

        await expect(dialog).toBeHidden()
        await expect(page.getByRole('button', { name: 'Modifier le lien « Is TDD dead? »' })).toBeFocused()
        await expect(cardTitles(page)).toHaveText(['Simple Made Easy', 'Is TDD dead?'])
    })

    test('should close on Cancel, and open on the saved values again', async ({ page }) => {
        let dialog = await openEdit(page, 'Is TDD dead?')
        await field(dialog, 'Title').fill('Brouillon')
        await dialog.getByRole('button', { name: 'Cancel' }).click()
        await expect(dialog).toBeHidden()

        dialog = await openEdit(page, 'Is TDD dead?')

        await expect(field(dialog, 'Title')).toHaveValue('Is TDD dead?')
    })
})

test('should delete a link after confirmation, then focus the title of the list', async ({ page }) => {
    await givenFood(IS_TDD_DEAD, TAR_PIT)
    await page.goto('/food')

    await page.getByRole('button', { name: 'Supprimer le lien « Is TDD dead? »' }).click()
    await page.getByRole('button', { name: 'Supprimer définitivement le lien « Is TDD dead? »' }).click()

    await expect(cardTitles(page)).toHaveText(['Out of the Tar Pit'])
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await page.reload()
    await expect(cardTitles(page)).toHaveText(['Out of the Tar Pit'])
})

test('should not scroll sideways on a 320 px wide phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await givenFood(IS_TDD_DEAD, TAR_PIT)
    await page.goto('/food')
    await expect(cardTitles(page)).toHaveCount(2)

    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
        0
    )
})
