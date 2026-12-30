import { expect, test } from './support/test'

const ICONS = [
    {
        selector: 'link[rel="icon"][href="/favicon.ico"]',
        path: '/favicon.ico',
        type: /^image\/(x-icon|vnd\.microsoft\.icon)$/
    },
    { selector: 'link[rel="icon"][href="/favicon.svg"]', path: '/favicon.svg', type: /^image\/svg\+xml/ },
    { selector: 'link[rel="apple-touch-icon"]', path: '/apple-touch-icon.png', type: /^image\/png$/ }
]

for (const { selector, path, type } of ICONS) {
    test(`should link ${path} from every page and serve it`, async ({ page, request }) => {
        for (const url of ['/', '/quotes']) {
            await page.goto(url)
            await expect(page.locator(selector)).toHaveCount(1)
        }

        const response = await request.get(path)

        expect(response.status()).toBe(200)
        expect(response.headers()['content-type']).toMatch(type)
    })
}
