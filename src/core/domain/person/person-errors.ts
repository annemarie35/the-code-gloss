export type InvalidPerson = { readonly kind: 'invalid-person'; readonly message: string }
export type PersonError = InvalidPerson

export const invalidPerson = (message: string): InvalidPerson => ({ kind: 'invalid-person', message })
