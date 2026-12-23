export type InvalidQuote = { readonly kind: 'invalid-quote'; readonly message: string }
export type QuoteError = InvalidQuote

export const invalidQuote = (message: string): InvalidQuote => ({ kind: 'invalid-quote', message })
