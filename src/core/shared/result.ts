export type Result<T, E> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E }

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value })

// const: keeps literal kinds ('not-found', not string) without `as const` at each call
export const err = <const E>(error: E): Result<never, E> => ({ ok: false, error })
