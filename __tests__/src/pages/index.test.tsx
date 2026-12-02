import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'
import Page from '@/src/pages/index'

vi.mock('@/src/actions/gloses-actions', () => ({
    getAllGlosesTerms: vi.fn().mockResolvedValue({ gloses: [], error: null }),
    addGlossTerm: vi.fn()
}))
vi.mock('@/src/client/api/ask-api', () => ({ askGloses: vi.fn() }))

describe('Gloses page', () => {
    it('should show the question box right under the menu, before the form to add a gloss', async () => {
        render(<Page />)

        const question = screen.getByRole('textbox', { name: 'Your question' })
        const addForm = screen.getByTestId('gloss-terms-form')

        expect(question.compareDocumentPosition(addForm) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(await screen.findByRole('button', { name: 'Ask' })).toBeInTheDocument()
    })
})
