import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import GlossQuestion from '@/src/components/gloss-question'
import { askGloses, AskResponse } from '@/src/client/api/ask-api'

vi.mock('@/src/client/api/ask-api', () => ({ askGloses: vi.fn() }))

const askGlosesMock = vi.mocked(askGloses)

const ANSWER = 'Your glose "Strangler fig" says to replace legacy code piece by piece.'

const askQuestion = async (question: string) => {
    await userEvent.type(screen.getByRole('textbox', { name: 'Your question' }), question)
    await userEvent.click(screen.getByRole('button', { name: 'Ask' }))
}

describe('GlossQuestion', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should keep the Ask button disabled while the question is blank', async () => {
        render(<GlossQuestion />)

        expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled()
        await userEvent.type(screen.getByRole('textbox', { name: 'Your question' }), '   ')
        expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled()
    })

    it('should limit the question to 500 characters, like the api', () => {
        render(<GlossQuestion />)

        expect(screen.getByRole('textbox', { name: 'Your question' })).toHaveAttribute('maxLength', '500')
    })

    it('should send the question and show the answer below it', async () => {
        askGlosesMock.mockResolvedValue({ answer: ANSWER, error: null })
        render(<GlossQuestion />)

        await askQuestion('What do my gloses say about legacy code?')

        expect(askGlosesMock).toHaveBeenCalledWith('What do my gloses say about legacy code?')
        expect(await screen.findByText(ANSWER)).toBeInTheDocument()
    })

    it('should say it is thinking and block a second question while the answer comes', async () => {
        let reply: (response: AskResponse) => void = () => {}
        askGlosesMock.mockReturnValue(new Promise((resolve) => (reply = resolve)))
        render(<GlossQuestion />)

        await askQuestion('What about TDD?')

        expect(screen.getByRole('button', { name: 'Thinking…' })).toBeDisabled()
        reply({ answer: ANSWER, error: null })
        expect(await screen.findByRole('button', { name: 'Ask' })).toBeEnabled()
    })

    it('should show the error instead of an answer', async () => {
        askGlosesMock.mockResolvedValueOnce({ answer: ANSWER, error: null }).mockResolvedValueOnce({
            answer: null,
            error: 'Trop de questions, réessaie dans une minute',
            code: 'too-many-questions'
        })
        render(<GlossQuestion />)

        await askQuestion('What about TDD?')
        await screen.findByText(ANSWER)
        await userEvent.click(screen.getByRole('button', { name: 'Ask' }))

        expect(await screen.findByText('Trop de questions, réessaie dans une minute')).toBeInTheDocument()
        expect(screen.queryByText(ANSWER)).not.toBeInTheDocument()
    })

    it('should free the button and show an error even if the call fails unexpectedly', async () => {
        askGlosesMock.mockRejectedValue(new Error('unexpected'))
        render(<GlossQuestion />)

        await askQuestion('What about TDD?')

        expect(await screen.findByText('Une erreur est survenue en posant la question')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Ask' })).toBeEnabled()
    })

    it('should show the answer as plain text, never as HTML', async () => {
        askGlosesMock.mockResolvedValue({ answer: '<img src=x onerror="alert(1)"> **TDD**', error: null })
        const { container } = render(<GlossQuestion />)

        await askQuestion('What about TDD?')

        expect(await screen.findByText('<img src=x onerror="alert(1)"> **TDD**')).toBeInTheDocument()
        expect(container.querySelector('img')).toBeNull()
    })
})
