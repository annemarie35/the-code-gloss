export const isReadOnly = (env: Record<string, string | undefined> = process.env): boolean => env.READ_ONLY === 'true'

export const READ_ONLY_RESPONSE = { error: 'Le site est en lecture seule pour le moment', code: 'read-only' }
