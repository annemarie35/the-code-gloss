export type InvalidGlose = { readonly kind: 'invalid-glose'; readonly message: string }
export type GloseError = InvalidGlose

export const invalidGlose = (message: string): InvalidGlose => ({ kind: 'invalid-glose', message })
