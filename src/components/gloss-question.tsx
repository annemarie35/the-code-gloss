import { FormEvent, useState } from 'react'
import { askGloses } from '@/src/client/api/ask-api'

// Same limit as the api, so a visitor cannot type a question that would be refused
const MAX_QUESTION_LENGTH = 500

export default function GlossQuestion() {
    const [question, setQuestion] = useState('')
    const [answer, setAnswer] = useState('')
    const [error, setError] = useState('')
    const [isPending, setIsPending] = useState(false)

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setIsPending(true)
        setAnswer('')
        setError('')
        const response = await askGloses(question)
        setIsPending(false)
        if (response.error !== null) {
            setError(response.error)
            return
        }
        setAnswer(response.answer)
    }

    return (
        <section className="mb-6">
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 rounded-lg shadow-md p-4 bg-[#FFECF5]">
                <label htmlFor="gloss-question" className="text-lg">
                    Ask your gloses
                </label>
                <textarea
                    id="gloss-question"
                    aria-label="Your question"
                    placeholder="What do my gloses say about refactoring legacy code? Quote the ones you use."
                    className="py-2 px-3 rounded-sm"
                    rows={2}
                    maxLength={MAX_QUESTION_LENGTH}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                />
                <button
                    type="submit"
                    disabled={isPending || question.trim() === ''}
                    className="self-start bg-[#C4338E] text-white px-4 py-2 rounded text-sm hover:opacity-90 disabled:opacity-50"
                >
                    {isPending ? 'Thinking…' : 'Ask'}
                </button>
            </form>
            <div aria-live="polite" className="mt-3">
                {error && <p className="text-red-500 text-sm">{error}</p>}
                {answer && <p className="whitespace-pre-wrap text-gray-800">{answer}</p>}
            </div>
        </section>
    )
}
