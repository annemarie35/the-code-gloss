import { expect, test } from './support/test'

const READ_LIMIT = 60

test('should still refuse a test that reads too much', async ({ request }) => {
    for (let read = 0; read < READ_LIMIT; read++) {
        expect((await request.get('/api/quotes')).status()).toBe(200)
    }

    const refused = await request.get('/api/quotes')

    expect(refused.status()).toBe(429)
    expect((await refused.json()).code).toBe('too-many-reads')
})

test('should not count the reads of the previous test against the next one', async ({ request, page }) => {
    expect((await request.get('/api/quotes')).status()).toBe(200)

    const quotesLoaded = page.waitForResponse('**/api/quotes')
    await page.goto('/quotes')

    expect((await quotesLoaded).status()).toBe(200)
})
