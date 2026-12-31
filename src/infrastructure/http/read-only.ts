export const isReadOnly = (env: Record<string, string | undefined> = process.env): boolean => env.READ_ONLY !== 'false'

export const READ_ONLY_RESPONSE = { error: 'Le site est en lecture seule pour le moment', code: 'read-only' }

export const ENGLISH_READ_ONLY_RESPONSE = { error: 'The site is read-only for now', code: 'read-only' }
