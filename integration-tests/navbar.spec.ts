import { expect, type Page, test } from './support/test'
import { clearGloses, connectionFromEnvironment, type E2eGlose, insertGloses } from './support/prepare-database'

const PAGES = [
    { path: '/', link: 'Gloses' },
    { path: '/about', link: 'About' },
    { path: '/people', link: 'People' },
    { path: '/quotes', link: 'Quotes' },
    { path: '/food', link: 'Food' },
    { path: '/books', link: 'Books' },
    { path: '/tags', link: 'Tags' },
    { path: '/feeds', link: 'Feeds' },
    { path: '/frise', link: 'Timeline' },
    { path: '/rss', link: 'RSS feed' }
]

const navigation = (page: Page) => page.getByRole('navigation', { name: 'Main' })

const horizontalOverflow = (page: Page) =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

const API_DOCUMENTATION = "Documentation de l'API"

const tooltipOf = (page: Page, label: string) =>
    navigation(page).getByRole('link', { name: label }).getByText(label, { exact: true })

test.describe('on a 320 px wide phone', () => {
    test.use({ viewport: { width: 320, height: 640 } })

    for (const { path } of PAGES) {
        test(`should not scroll ${path} sideways`, async ({ page }) => {
            await page.goto(path)
            await expect(page.getByRole('banner')).toBeVisible()

            expect(await horizontalOverflow(page)).toBe(0)

            await page.getByRole('button', { name: 'Menu' }).click()
            await expect(navigation(page).getByRole('link', { name: 'About' })).toBeVisible()
            expect(await horizontalOverflow(page)).toBe(0)
        })
    }
})

test.describe('on a 320 px wide phone, with the menu open', () => {
    test.use({ viewport: { width: 320, height: 640 } })

    test('should show the tooltip of the API documentation icon without scrolling sideways', async ({ page }) => {
        await page.goto('/quotes')
        await page.getByRole('button', { name: 'Menu' }).click()

        await navigation(page).getByRole('link', { name: API_DOCUMENTATION }).hover()

        await expect(tooltipOf(page, API_DOCUMENTATION)).toBeVisible()
        expect(await horizontalOverflow(page)).toBe(0)
    })
})

test.describe('on a 375 px wide phone', () => {
    test.use({ viewport: { width: 375, height: 700 } })

    test('should open the links from the menu button, by the brand', async ({ page }) => {
        await page.goto('/quotes')
        const menu = page.getByRole('button', { name: 'Menu' })
        const brand = page.getByRole('link', { name: 'The Code Gloss, home' })

        await expect(navigation(page).getByRole('link', { name: 'About' })).toBeHidden()
        const [menuBox, brandBox] = [await menu.boundingBox(), await brand.boundingBox()]
        expect(
            Math.abs(
                (menuBox?.y ?? 0) + (menuBox?.height ?? 0) / 2 - ((brandBox?.y ?? 0) + (brandBox?.height ?? 0) / 2)
            )
        ).toBeLessThan(8)

        await menu.click()

        await expect(menu).toHaveAttribute('aria-expanded', 'true')
        await expect(navigation(page).getByRole('link', { name: 'Tags' })).toBeVisible()
    })
})

test.describe('at 1319 px, the widest window with the menu button', () => {
    test.use({ viewport: { width: 1319, height: 700 } })

    test('should fold the links behind the menu button', async ({ page }) => {
        await page.goto('/quotes')

        await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible()
        await expect(navigation(page).getByRole('link', { name: 'About' })).toBeHidden()
    })
})

test.describe('at 1320 px, the narrowest window without the menu button', () => {
    test.use({ viewport: { width: 1320, height: 700 } })

    test('should keep the links on the line of the brand', async ({ page }) => {
        await page.goto('/quotes')
        const brandBox = await page.getByRole('link', { name: 'The Code Gloss, home' }).boundingBox()
        const linkBox = await navigation(page).getByRole('link', { name: 'Timeline' }).boundingBox()

        await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden()
        const middle = (box: typeof brandBox) => (box?.y ?? 0) + (box?.height ?? 0) / 2
        expect(Math.abs(middle(linkBox) - middle(brandBox))).toBeLessThan(8)
    })
})

test.describe('on a wide screen', () => {
    test.use({ viewport: { width: 1440, height: 800 } })

    for (const { path, link } of PAGES) {
        test(`should mark ${link} as the current page on ${path}`, async ({ page }) => {
            await page.goto(path)

            await expect(navigation(page).locator('[aria-current="page"]')).toHaveCount(1)
            await expect(navigation(page).getByRole('link', { name: link, exact: true })).toHaveAttribute(
                'aria-current',
                'page'
            )
        })
    }

    test('should show the links in the bar, without the menu button', async ({ page }) => {
        await page.goto('/quotes')

        await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden()
        await expect(navigation(page).getByRole('link', { name: 'About' })).toBeVisible()
    })

    test('should give every link of the bar a target of at least 44 × 44 px', async ({ page }) => {
        await page.goto('/quotes')

        for (const link of await navigation(page).getByRole('link').all()) {
            const box = await link.boundingBox()
            expect(box?.width).toBeGreaterThanOrEqual(44)
            expect(box?.height).toBeGreaterThanOrEqual(44)
        }
    })

    test('should bring the add form into view, under the bar, from the Add a gloss button above the gloses', async ({
        page
    }) => {
        const gloses: E2eGlose[] = Array.from({ length: 12 }, (_, index) => ({
            title: `Glose ${index + 1}`,
            description: 'Une glose qui pousse le formulaire vers le bas',
            tags: 'Design',
            themes: ['CRAFT'],
            createdAt: '2026-12-30T12:00:00.000Z'
        }))
        await clearGloses(connectionFromEnvironment())
        await insertGloses(connectionFromEnvironment(), gloses)
        await page.goto('/')

        await page.getByRole('link', { name: 'Add a gloss' }).click()

        await expect(page).toHaveURL('/#add-gloss')
        await expect(page.getByText('Glose 12', { exact: true })).toBeAttached()
        const form = page.getByTestId('gloss-terms-form')
        await expect(form).toBeInViewport()
        const [barBox, formBox] = [await page.getByRole('banner').boundingBox(), await form.boundingBox()]
        expect(formBox?.y).toBeGreaterThanOrEqual((barBox?.y ?? 0) + (barBox?.height ?? 0))
    })

    test('should give the tab the title of the page', async ({ page }) => {
        await page.goto('/quotes')

        await expect(page).toHaveTitle('Quotes · The Code Gloss')
    })

    for (const label of ['RSS feed', API_DOCUMENTATION]) {
        test(`should name the ${label} icon in a tooltip on hover, inside the window`, async ({ page }) => {
            await page.goto('/quotes')
            await expect(tooltipOf(page, label)).toBeHidden()

            await navigation(page).getByRole('link', { name: label }).hover()

            await expect(tooltipOf(page, label)).toBeVisible()
            const box = await tooltipOf(page, label).boundingBox()
            expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(1440)
            expect(await horizontalOverflow(page)).toBe(0)
        })
    }

    test('should name the icon in a tooltip on keyboard focus, until Escape is pressed', async ({ page }) => {
        await page.goto('/quotes')
        await navigation(page).getByRole('link', { name: 'RSS feed' }).focus()

        await page.keyboard.press('Tab')

        await expect(navigation(page).getByRole('link', { name: API_DOCUMENTATION })).toBeFocused()
        await expect(tooltipOf(page, API_DOCUMENTATION)).toBeVisible()

        await page.keyboard.press('Escape')

        await expect(tooltipOf(page, API_DOCUMENTATION)).toBeHidden()
        await expect(navigation(page).getByRole('link', { name: API_DOCUMENTATION })).toBeFocused()
    })

    test('should dismiss the tooltip of a hovered icon with Escape, without moving the pointer', async ({ page }) => {
        await page.goto('/quotes')
        await navigation(page).getByRole('link', { name: 'RSS feed' }).hover()
        await expect(tooltipOf(page, 'RSS feed')).toBeVisible()

        await page.keyboard.press('Escape')

        await expect(tooltipOf(page, 'RSS feed')).toBeHidden()
    })
})
