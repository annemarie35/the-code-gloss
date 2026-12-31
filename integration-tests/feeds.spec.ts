import { expect, type Page, test } from './support/test'
import { FEED_SERVER_PORT } from './support/feed-server'
import { clearFeedSubscriptions, connectionFromEnvironment } from './support/prepare-database'

const FEED_URL = `http://127.0.0.1:${FEED_SERVER_PORT}/craft-feed.xml`
const BROKEN_FEED_URL = `http://127.0.0.1:${FEED_SERVER_PORT}/broken.xml`
const EMPTY_PAGE = 'No feed for now'

test.describe.configure({ mode: 'serial' })

test.beforeEach(async () => {
    await clearFeedSubscriptions(connectionFromEnvironment())
})

const addFeed = async (page: Page, url: string) => {
    await page.getByRole('textbox', { name: 'RSS feed address' }).fill(url)
    await page.getByRole('button', { name: 'Add' }).click()
}

const listTitle = (page: Page) => page.getByRole('heading', { level: 1, name: /^Feeds/ })

const removeButton = (page: Page, url: string) => page.getByRole('button', { name: `Supprimer ${url}` })

const expectCraftArticles = async (page: Page) => {
    await expect(page.getByRole('heading', { name: 'Mechanical sympathy' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Boy scout rule' })).toBeVisible()
    await expect(page.getByText('Write code that works with the hardware, not against it.')).toBeVisible()
    await expect(page.getByText('Leave the code cleaner than you found it.')).toBeVisible()
    await expect(page.getByText('Craft feed')).toHaveCount(2)
    await expect(page.getByRole('link', { name: 'Lire →' }).first()).toHaveAttribute(
        'href',
        `http://127.0.0.1:${FEED_SERVER_PORT}/articles/mechanical-sympathy`
    )
}

test('should subscribe to a feed, keep it after a reload, refuse it twice and unsubscribe from it', async ({
    page
}) => {
    await page.goto('/feeds')
    await expect(listTitle(page)).toHaveText('Feeds')
    await expect(page.getByText(EMPTY_PAGE)).toBeVisible()

    await addFeed(page, FEED_URL)
    await expect(removeButton(page, FEED_URL)).toBeVisible()
    await expectCraftArticles(page)
    await expect(listTitle(page)).toHaveText('Feeds (1)')

    await page.reload()
    await expect(removeButton(page, FEED_URL)).toBeVisible()
    await expectCraftArticles(page)

    await addFeed(page, FEED_URL)
    await expect(page.getByText(`Flux déjà ajouté : ${FEED_URL}`)).toBeVisible()
    await expect(removeButton(page, FEED_URL)).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'Mechanical sympathy' })).toHaveCount(1)

    await removeButton(page, FEED_URL).click()
    await expect(removeButton(page, FEED_URL)).toHaveCount(0)
    await expect(listTitle(page)).toHaveText('Feeds')
    await expect(page.getByRole('heading', { name: 'Mechanical sympathy' })).toHaveCount(0)
    await expect(page.getByText(EMPTY_PAGE)).toBeVisible()

    await page.reload()
    await expect(page.getByText(EMPTY_PAGE)).toBeVisible()
    await expect(removeButton(page, FEED_URL)).toHaveCount(0)
})

test('should tell that a feed cannot be reached', async ({ page }) => {
    await page.goto('/feeds')

    await addFeed(page, BROKEN_FEED_URL)

    await expect(removeButton(page, BROKEN_FEED_URL)).toBeVisible()
    await expect(page.getByText(`Flux injoignable : ${BROKEN_FEED_URL}`)).toBeVisible()
})

test('should bring the add form into view from the Add a feed button', async ({ page }) => {
    await page.goto('/feeds')
    await addFeed(page, FEED_URL)
    await expectCraftArticles(page)
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(page.getByRole('form', { name: 'Add a new feed' })).not.toBeInViewport()

    await page.getByRole('link', { name: 'Add a feed' }).click()

    await expect(page).toHaveURL(/\/feeds#add-feed-subscription$/)
    await expect(page.getByRole('form', { name: 'Add a new feed' })).toBeInViewport()
})
