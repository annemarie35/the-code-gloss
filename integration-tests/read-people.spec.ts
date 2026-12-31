import { expect, type Page, test } from './support/test'
import { clearPeople, connectionFromEnvironment, type E2ePerson, insertPeople } from './support/prepare-database'

const ADA: E2ePerson = {
    firstName: 'Ada',
    lastName: 'Lovelace',
    nickname: 'ada_codes',
    blogUrl: 'https://ada.example.com/',
    linkedinUrl: 'https://linkedin.example.com/in/ada',
    biography: 'Wrote the first published program.',
    yearOfBirth: 1815,
    tags: 'Pioneer, Analytical engine',
    themes: ['COMPUTER_SCIENCE'],
    createdAt: '2026-11-24T12:00:00.000Z'
}
const GRACE: E2ePerson = {
    firstName: 'Grace',
    lastName: 'Hopper',
    biography: 'Built the first compiler.',
    tags: 'Compiler',
    themes: ['COMPUTER_SCIENCE', 'SOFTWARE_ENGINEERING'],
    createdAt: '2026-10-05T12:00:00.000Z'
}
const PLATO: E2ePerson = { firstName: 'Plato', tags: 'Philosophy', createdAt: '2026-09-15T12:00:00.000Z' }

const ERROR_MESSAGE = /Une erreur est survenue/
const LOADING_MESSAGE = 'Chargement des données en cours'
const EMPTY_MESSAGE = 'Aucune personne pour le moment'

const blockHeightShare = async (page: Page, title: ReturnType<Page['getByRole']>) => {
    const box = await title.locator('..').boundingBox()
    const viewport = page.viewportSize()
    return (box?.height ?? 0) / (viewport?.height ?? 1)
}

test.beforeEach(async () => {
    await clearPeople(connectionFromEnvironment())
})

const givenPeople = (...people: E2ePerson[]) => insertPeople(connectionFromEnvironment(), people)

const cardNames = (page: Page) => page.getByRole('heading', { level: 2 })

const card = (page: Page, fullName: string) =>
    page.getByRole('heading', { level: 2, name: fullName, exact: true }).locator('..')

const fillForm = async (page: Page, fields: Record<string, string>) => {
    for (const [name, value] of Object.entries(fields)) {
        await page.getByRole('textbox', { name, exact: true }).fill(value)
    }
}

const submitForm = (page: Page) => page.getByRole('button', { name: 'Ajouter', exact: true }).click()

test('should display every field of a person', async ({ page }) => {
    await givenPeople(ADA)

    await page.goto('/people')

    const ada = card(page, 'Ada Lovelace')
    await expect(ada.getByText('@ada_codes', { exact: true })).toBeVisible()
    await expect(ada.getByText('Wrote the first published program.')).toBeVisible()
    await expect(ada.getByText('1815', { exact: true })).toBeVisible()
    await expect(ada.getByText('24 novembre 2026')).toBeVisible()
    await expect(ada.getByText('Pioneer', { exact: true })).toBeVisible()
    await expect(ada.getByText('Analytical engine', { exact: true })).toBeVisible()
    await expect(ada.getByRole('link', { name: 'Blog' })).toHaveAttribute('href', 'https://ada.example.com/')
    await expect(ada.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
        'href',
        'https://linkedin.example.com/in/ada'
    )
})

test('should display nothing for the missing fields of a person', async ({ page }) => {
    await givenPeople(PLATO)

    await page.goto('/people')

    const plato = card(page, 'Plato')
    await expect(plato.getByText('Philosophy', { exact: true })).toBeVisible()
    await expect(plato.getByText('15 septembre 2026')).toBeVisible()
    await expect(plato.getByRole('link')).toHaveCount(0)
    await expect(plato.getByText('@')).toHaveCount(0)
    await expect(plato.getByText(/null|undefined/)).toHaveCount(0)
})

test('should display every person, the last created first', async ({ page }) => {
    await givenPeople(GRACE, ADA, PLATO)

    await page.goto('/people')

    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper', 'Plato'])
    await expect(listTitle(page)).toHaveText('People (3)')
})

const themeButton = (page: Page, theme: string) => page.getByRole('button', { name: theme, exact: true })

test('should list the themes of a person on its card', async ({ page }) => {
    await givenPeople(GRACE, PLATO)

    await page.goto('/people')

    await expect(card(page, 'Grace Hopper').getByRole('list', { name: 'Thèmes' }).getByRole('listitem')).toHaveText([
        'COMPUTER SCIENCE',
        'SOFTWARE ENGINEERING'
    ])
    await expect(card(page, 'Plato').getByRole('list', { name: 'Thèmes' })).toHaveCount(0)
})

test('should keep only the people of the selected themes, and show everybody again once unselected', async ({
    page
}) => {
    await givenPeople(ADA, GRACE, PLATO)
    await page.goto('/people')
    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper', 'Plato'])

    const softwareEngineering = themeButton(page, 'SOFTWARE ENGINEERING')
    await softwareEngineering.click()
    await expect(softwareEngineering).toHaveAttribute('aria-pressed', 'true')
    await expect(cardNames(page)).toHaveText(['Grace Hopper'])

    await themeButton(page, 'DDD').click()
    await expect(cardNames(page)).toHaveText(['Grace Hopper'])

    await softwareEngineering.click()
    await expect(cardNames(page)).toHaveCount(0)
    await expect(page.getByText('Aucune personne pour ces thèmes')).toBeVisible()

    await themeButton(page, 'DDD').click()
    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper', 'Plato'])
    await expect(page.getByText('Aucune personne pour ces thèmes')).toHaveCount(0)
})

test('should find an added person by the theme checked in the form', async ({ page }) => {
    await givenPeople(ADA)
    await page.goto('/people')

    await fillForm(page, { 'first name': 'Kent', 'last name': 'Beck', tags: 'TDD' })
    await page.getByRole('group', { name: 'Thèmes' }).getByRole('checkbox', { name: 'TEST', exact: true }).check()
    await submitForm(page)
    await expect(page.getByText('Kent ajouté(e) avec succès')).toBeVisible()

    await page.reload()
    await themeButton(page, 'TEST').click()

    await expect(cardNames(page)).toHaveText(['Kent Beck'])
    await expect(card(page, 'Kent Beck').getByRole('list', { name: 'Thèmes' })).toHaveText('TEST')
})

test('should tell that there is nobody yet, with neither card nor error', async ({ page }) => {
    const peopleLoaded = page.waitForResponse('**/api/people')
    await page.goto('/people')

    expect((await peopleLoaded).status()).toBe(200)
    await expect(page.getByText(EMPTY_MESSAGE)).toBeVisible()
    expect(await blockHeightShare(page, page.getByRole('heading', { level: 1, name: 'People' }))).toBeLessThan(0.5)
    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(cardNames(page)).toHaveCount(0)
    await expect(page.getByText(ERROR_MESSAGE)).toHaveCount(0)
})

test('should tell that the people cannot be read', async ({ page }) => {
    await page.route('**/api/people', (route) => route.fulfill({ status: 500, json: { error: 'Erreur interne' } }))

    await page.goto('/people')

    await expect(page.getByText(ERROR_MESSAGE)).toBeVisible()
    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(cardNames(page)).toHaveCount(0)
    await expect(page.getByText(EMPTY_MESSAGE)).toHaveCount(0)
})

test('should display an added person before the others, without reloading the page', async ({ page }) => {
    await givenPeople(ADA)
    await page.goto('/people')
    await expect(cardNames(page)).toHaveText(['Ada Lovelace'])

    await page.getByRole('textbox', { name: 'first name', exact: true }).fill('Grace')
    await page.getByRole('textbox', { name: 'last name', exact: true }).fill('Hopper')
    await page.getByRole('textbox', { name: 'biography', exact: true }).fill('Built the first compiler.')
    await page.getByRole('textbox', { name: 'tags', exact: true }).fill('Compiler')
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click()

    await expect(page.getByText('Grace ajouté(e) avec succès')).toBeVisible()
    await expect(cardNames(page)).toHaveText(['Grace Hopper', 'Ada Lovelace'])
    await expect(card(page, 'Grace Hopper').getByText('Built the first compiler.')).toBeVisible()
})

test('should keep every field of an added person', async ({ page }) => {
    await page.goto('/people')

    await fillForm(page, {
        'first name': 'Grace',
        'last name': 'Hopper',
        nickname: 'amazing_grace',
        'blog url': 'https://grace.example.com/',
        'linkedin url': 'https://linkedin.example.com/in/grace',
        biography: 'Built the first compiler.',
        tags: 'Compiler, COBOL'
    })
    await page.getByRole('spinbutton', { name: 'year of birth', exact: true }).fill('1906')
    await submitForm(page)
    await expect(page.getByText('Grace ajouté(e) avec succès')).toBeVisible()

    await page.reload()

    const grace = card(page, 'Grace Hopper')
    await expect(grace.getByText('@amazing_grace', { exact: true })).toBeVisible()
    await expect(grace.getByText('Built the first compiler.')).toBeVisible()
    await expect(grace.getByText('1906', { exact: true })).toBeVisible()
    await expect(grace.getByText('Ajouté le')).toBeVisible()
    await expect(grace.getByText('Compiler', { exact: true })).toBeVisible()
    await expect(grace.getByText('COBOL', { exact: true })).toBeVisible()
    await expect(grace.getByRole('link', { name: 'Blog' })).toHaveAttribute('href', 'https://grace.example.com/')
    await expect(grace.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
        'href',
        'https://linkedin.example.com/in/grace'
    )
})

test('should add a person with the required fields only', async ({ page }) => {
    await page.goto('/people')

    await fillForm(page, { 'first name': 'Grace', 'last name': 'Hopper', tags: 'Compiler' })
    await submitForm(page)
    await expect(page.getByText('Grace ajouté(e) avec succès')).toBeVisible()

    await page.reload()

    const grace = card(page, 'Grace Hopper')
    await expect(grace.getByText('Compiler', { exact: true })).toBeVisible()
    await expect(grace.getByRole('link')).toHaveCount(0)
    await expect(grace.getByText('@')).toHaveCount(0)
    await expect(grace.getByText(/null|undefined|NaN/)).toHaveCount(0)
})

test('should tell that a person cannot be added, and keep the others on screen', async ({ page }) => {
    await givenPeople(ADA)
    await page.route('**/api/people', (route) =>
        route.request().method() === 'POST'
            ? route.fulfill({ status: 500, json: { error: 'Erreur interne' } })
            : route.continue()
    )
    await page.goto('/people')
    await expect(cardNames(page)).toHaveText(['Ada Lovelace'])

    await fillForm(page, { 'first name': 'Grace', 'last name': 'Hopper', tags: 'Compiler' })
    await submitForm(page)

    await expect(page.getByText("Une erreur est survenue dans l'ajout d'une personne")).toBeVisible()
    await expect(page.getByText(/avec succès/)).toHaveCount(0)
    await expect(cardNames(page)).toHaveText(['Ada Lovelace'])
})

test('should tell why a person is refused, and keep what was typed', async ({ page }) => {
    await page.goto('/people')

    await fillForm(page, {
        'first name': 'G'.repeat(101),
        'last name': 'Hopper',
        biography: 'Built the first compiler.',
        tags: 'Compiler'
    })
    await submitForm(page)

    await expect(page.getByText('Le prénom ne doit pas dépasser 100 caractères')).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'biography', exact: true })).toHaveValue('Built the first compiler.')

    await page.reload()

    await expect(page.getByText(LOADING_MESSAGE)).toHaveCount(0)
    await expect(cardNames(page)).toHaveCount(0)
})

const READ_ONLY = 'Le site est en lecture seule pour le moment'

const deleteButton = (page: Page, fullName: string) =>
    page.getByRole('button', { name: `Supprimer ${fullName}`, exact: true })

const confirmation = (page: Page, fullName: string) => page.getByRole('dialog', { name: `Supprimer ${fullName} ?` })

const confirmButton = (page: Page, fullName: string) =>
    page.getByRole('button', { name: `Supprimer définitivement ${fullName}`, exact: true })

const cancelButton = (page: Page, fullName: string) =>
    page.getByRole('button', { name: `Annuler la suppression de ${fullName}`, exact: true })

const listTitle = (page: Page) => page.getByRole('heading', { level: 1, name: /^People/ })

const refuseDeletions = (page: Page) =>
    page.route(
        ({ pathname, searchParams }) => pathname === '/api/people' && searchParams.has('id'),
        (route) => route.fulfill({ status: 403, json: { error: READ_ONLY, code: 'read-only' } })
    )

const recordDeletions = (page: Page) => {
    const deletions: string[] = []
    page.on('request', (request) => {
        if (request.method() === 'DELETE') deletions.push(request.url())
    })
    return deletions
}

test('should remove a deleted person only, for good, once the deletion is confirmed', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    await page.goto('/people')
    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper'])

    await deleteButton(page, 'Ada Lovelace').click()
    await expect(confirmation(page, 'Ada Lovelace')).toBeVisible()
    const personDeleted = page.waitForResponse((response) => response.request().method() === 'DELETE')
    await confirmButton(page, 'Ada Lovelace').click()
    expect((await personDeleted).status()).toBe(200)

    await expect(confirmation(page, 'Ada Lovelace')).toBeHidden()
    await expect(cardNames(page)).toHaveText(['Grace Hopper'])
    await expect(listTitle(page)).toBeFocused()

    await page.reload()

    await expect(cardNames(page)).toHaveText(['Grace Hopper'])
})

test('should keep a person whose deletion is refused, tell why, and let the visitor try again', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    await refuseDeletions(page)
    await page.goto('/people')

    await deleteButton(page, 'Ada Lovelace').click()
    await confirmButton(page, 'Ada Lovelace').click()

    await expect(confirmation(page, 'Ada Lovelace').getByRole('alert')).toHaveText(READ_ONLY)
    await expect(confirmButton(page, 'Ada Lovelace')).toBeFocused()

    await page.unrouteAll()
    await confirmButton(page, 'Ada Lovelace').click()

    await expect(confirmation(page, 'Ada Lovelace')).toBeHidden()
    await expect(cardNames(page)).toHaveText(['Grace Hopper'])
})

test('should delete nobody when the visitor cancels, with the button or with Escape', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    const deletions = recordDeletions(page)
    await page.goto('/people')

    await deleteButton(page, 'Ada Lovelace').click()
    await expect(cancelButton(page, 'Ada Lovelace')).toBeFocused()
    await cancelButton(page, 'Ada Lovelace').click()

    await expect(confirmation(page, 'Ada Lovelace')).toBeHidden()
    await expect(deleteButton(page, 'Ada Lovelace')).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(confirmation(page, 'Ada Lovelace')).toBeVisible()
    await page.keyboard.press('Escape')

    await expect(confirmation(page, 'Ada Lovelace')).toBeHidden()
    await expect(deleteButton(page, 'Ada Lovelace')).toBeFocused()
    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper'])
    expect(deletions).toEqual([])
})

test('should delete a person with the keyboard alone', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    await page.goto('/people')

    await deleteButton(page, 'Ada Lovelace').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(confirmButton(page, 'Ada Lovelace')).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(cardNames(page)).toHaveText(['Grace Hopper'])
    await expect(listTitle(page)).toBeFocused()
})

test('should keep the page out of reach while the confirmation is open', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    await page.goto('/people')

    await deleteButton(page, 'Ada Lovelace').click()
    await page.getByRole('textbox', { name: 'first name', exact: true }).focus()

    await expect(page.getByRole('textbox', { name: 'first name', exact: true })).not.toBeFocused()
    await expect(cancelButton(page, 'Ada Lovelace')).toBeFocused()
})

test('should delete nobody on a double click on a delete button', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    const deletions = recordDeletions(page)
    await page.goto('/people')

    await deleteButton(page, 'Ada Lovelace').dblclick()

    await expect(confirmation(page, 'Ada Lovelace')).toBeVisible()
    await expect(cardNames(page)).toHaveText(['Ada Lovelace', 'Grace Hopper'])
    expect(deletions).toEqual([])
})

test('should send one deletion for a double click on the confirmation, even when it is refused', async ({ page }) => {
    await givenPeople(ADA, GRACE)
    await refuseDeletions(page)
    const deletions = recordDeletions(page)
    await page.goto('/people')

    await deleteButton(page, 'Ada Lovelace').click()
    await confirmButton(page, 'Ada Lovelace').dblclick()

    await expect(confirmation(page, 'Ada Lovelace').getByRole('alert')).toHaveText(READ_ONLY)
    expect(deletions).toHaveLength(1)
})

test('should not delete the next person with a second click at the same place', async ({ page }) => {
    await givenPeople(
        { firstName: 'Ada', lastName: 'Lovelace', tags: 'Pioneer', createdAt: '2026-11-24T12:00:00.000Z' },
        { firstName: 'Grace', lastName: 'Hopper', tags: 'Compiler', createdAt: '2026-10-05T12:00:00.000Z' }
    )
    await page.setViewportSize({ width: 600, height: 1200 })
    const deletions = recordDeletions(page)
    await page.goto('/people')
    const box = await deleteButton(page, 'Ada Lovelace').boundingBox()
    if (!box) throw new Error('no delete button for Ada Lovelace')
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2

    await page.mouse.click(x, y)
    await confirmButton(page, 'Ada Lovelace').click()
    await expect(cardNames(page)).toHaveText(['Grace Hopper'])
    const graceBox = await deleteButton(page, 'Grace Hopper').boundingBox()
    expect(graceBox?.y).toBeLessThan(y)
    expect((graceBox?.y ?? 0) + (graceBox?.height ?? 0)).toBeGreaterThan(y)
    await page.mouse.click(x, y)

    await expect(confirmation(page, 'Grace Hopper')).toBeVisible()
    await expect(cardNames(page)).toHaveText(['Grace Hopper'])
    expect(deletions).toHaveLength(1)
})

test('should give every deletion button a target of at least 24 pixels', async ({ page }) => {
    await givenPeople(ADA)
    await page.goto('/people')

    const buttons = [deleteButton(page, 'Ada Lovelace')]
    await buttons[0].click()
    buttons.push(cancelButton(page, 'Ada Lovelace'), confirmButton(page, 'Ada Lovelace'))

    for (const button of buttons) {
        const box = await button.boundingBox()
        expect(box?.width).toBeGreaterThanOrEqual(24)
        expect(box?.height).toBeGreaterThanOrEqual(24)
    }
})
