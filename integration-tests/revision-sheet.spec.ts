import { expect, type Page, test } from '@playwright/test'
import { clearGloses, connectionFromEnvironment, type E2eGlose, insertGloses } from './support/prepare-database'

const TDD: E2eGlose = {
    title: 'TDD',
    description: 'Write a failing test first.',
    tags: 'Kent Beck',
    themes: ['TEST'],
    createdAt: '2026-11-24T12:00:00.000Z'
}
const DDD: E2eGlose = {
    title: 'DDD',
    description: 'Model the software on the language of the business.',
    tags: 'Eric Evans',
    themes: ['DDD'],
    createdAt: '2026-11-25T12:00:00.000Z'
}
const REFUSED: E2eGlose = {
    title: 'Glose [refusal]',
    description: 'The fake Claude server refuses to write its sheet.',
    tags: 'e2e',
    themes: ['TEST'],
    createdAt: '2026-11-26T12:00:00.000Z'
}

test.beforeEach(async () => {
    await clearGloses(connectionFromEnvironment())
    await insertGloses(connectionFromEnvironment(), [TDD, DDD, REFUSED])
})

const sheetButton = (page: Page, { title }: E2eGlose) =>
    page
        .getByRole('heading', { level: 2, name: title, exact: true })
        .locator('..')
        .getByRole('button', { name: 'Fiche de révision' })

test('should generate the revision sheet of a glose with the keyboard, in the language chosen', async ({ page }) => {
    await page.goto('/')
    const button = sheetButton(page, DDD)

    await button.focus()
    await expect(page.getByRole('tooltip', { name: 'Générer une fiche de révision avec Claude' })).toBeVisible()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog', { name: 'Fiche de révision : DDD' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('radio', { name: 'Français' })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(dialog.getByRole('radio', { name: 'English' })).toBeChecked()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Générer' })).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(dialog.getByText('Fiche de test (en) : DDD')).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Régénérer' })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(button).toBeFocused()
})

test('should tell that the assistant cannot answer when Claude refuses to write the sheet', async ({ page }) => {
    await page.goto('/')
    await sheetButton(page, REFUSED).click()
    const dialog = page.getByRole('dialog', { name: 'Fiche de révision : Glose [refusal]' })

    await dialog.getByRole('button', { name: 'Générer' }).click()

    await expect(dialog.getByRole('alert')).toHaveText("L'assistant ne peut pas répondre pour le moment")
    await expect(dialog.getByRole('button', { name: 'Copier la fiche' })).toHaveCount(0)
})
