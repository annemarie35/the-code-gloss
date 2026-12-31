import { expect, type Page, type Response, test } from './support/test'
import { clearGloses, connectionFromEnvironment, type E2eGlose, insertGloses } from './support/prepare-database'

const TDD: E2eGlose = {
    title: 'TDD',
    description: 'Write a failing test first.',
    tags: 'Kent Beck, Red green refactor',
    themes: ['CRAFT', 'TEST'],
    createdAt: '2026-11-24T12:00:00.000Z'
}

const READ_ONLY_BODY = { error: 'Le site est en lecture seule', code: 'read-only' }

const operation = (page: Page, id: string) => page.locator(`#operations-${id}`)

const tryItOut = async (page: Page, id: string) => {
    const block = operation(page, id)
    await block.locator('.opblock-summary-control').click()
    await block.getByRole('button', { name: 'Try it out' }).click()
    await block.getByRole('button', { name: 'Execute' }).click()
    return block.locator('.live-responses-table tbody .response-col_status')
}

const SWAGGER_UI_MARKER = 'opblock-summary-control'

const scriptsLoadedBy = async (page: Page, path: string) => {
    const scripts = new Map<string, Promise<string>>()
    const record = (response: Response) => {
        if (response.request().resourceType() === 'script')
            scripts.set(new URL(response.url()).pathname, response.text())
    }
    page.on('response', record)
    await page.goto(path, { waitUntil: 'networkidle' })
    page.off('response', record)
    return scripts
}

const swaggerUiScripts = async (scripts: Map<string, Promise<string>>) => {
    const found: string[] = []
    for (const [path, text] of scripts) if ((await text).includes(SWAGGER_UI_MARKER)) found.push(path)
    return found
}

test.beforeEach(async () => {
    await clearGloses(connectionFromEnvironment())
})

test('should be reached from the About page and list the routes of the spec', async ({ page }) => {
    await page.goto('/about')
    await page
        .getByRole('link', { name: "Documentation de l'API" })
        .filter({ hasNot: page.locator('svg') })
        .click()

    await expect(page).toHaveURL('/api-documentation')
    await expect(page).toHaveTitle('API · The Code Gloss')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('code-gloss')
    for (const route of ['/api/gloses', '/api/people', '/api/feeds', '/api/ask', '/api/rss']) {
        await expect(page.getByRole('main').getByText(route, { exact: true }).first()).toBeVisible()
    }
})

test('should be reached from the icon of the navigation bar', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: "Documentation de l'API" }).click()

    await expect(page).toHaveURL('/api-documentation')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('code-gloss')
    await expect(
        page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: "Documentation de l'API" })
    ).toHaveAttribute('aria-current', 'page')
})

test('should call the API of the site that serves the page', async ({ page, baseURL }) => {
    await insertGloses(connectionFromEnvironment(), [TDD])
    await page.goto('/api-documentation')

    await expect(page.locator('.servers select option')).toHaveText([baseURL!])
    const status = await tryItOut(page, 'gloses-listGloses')

    await expect(status).toHaveText('200')
    await expect(operation(page, 'gloses-listGloses').locator('.request-url')).toContainText(`${baseURL}/api/gloses`)
    await expect(operation(page, 'gloses-listGloses').locator('.live-responses-table')).toContainText(
        'Write a failing test first.'
    )
})

test('should show the 403 read-only answer of a write', async ({ page }) => {
    await page.route('**/api/gloses', (route) =>
        route.request().method() === 'POST'
            ? route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify(READ_ONLY_BODY) })
            : route.continue()
    )
    await page.goto('/api-documentation')

    const status = await tryItOut(page, 'gloses-addGlose')

    await expect(status).toHaveText('403')
    await expect(operation(page, 'gloses-addGlose').locator('.live-responses-table')).toContainText('read-only')
})

test('should send no request outside the site and log no error', async ({ page, baseURL }) => {
    const outside: string[] = []
    const errors: string[] = []
    page.on('request', (request) => {
        const url = request.url()
        if (!url.startsWith('data:') && new URL(url).origin !== baseURL) outside.push(url)
    })
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
    })
    await insertGloses(connectionFromEnvironment(), [TDD])
    await page.goto('/api-documentation')

    await expect(await tryItOut(page, 'gloses-listGloses')).toHaveText('200')

    expect(outside).toEqual([])
    expect(errors).toEqual([])
})

test('should load Swagger UI on the API documentation page only', async ({ page }) => {
    const apiDocs = await scriptsLoadedBy(page, '/api-documentation')
    await expect(page.locator('.swagger-ui .opblock').first()).toBeVisible()
    const home = await scriptsLoadedBy(page, '/')
    const about = await scriptsLoadedBy(page, '/about')

    expect(await swaggerUiScripts(apiDocs)).not.toEqual([])
    expect(await swaggerUiScripts(home)).toEqual([])
    expect(await swaggerUiScripts(about)).toEqual([])
})
