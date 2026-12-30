export const THEMES = [
    'OPS',
    'CRAFT',
    'DATABASE',
    'DDD',
    'AGILE',
    'DESIGN',
    'TEST',
    'WEB',
    'ARCHITECTURE',
    'SOFTWARE_ENGINEERING',
    'AI',
    'COMPUTER_SCIENCE'
] as const
export type Theme = (typeof THEMES)[number]

export const themeLabel = (theme: Theme): string => theme.replace(/_/g, ' ')

export const isTheme = (value: unknown): value is Theme =>
    typeof value === 'string' && (THEMES as readonly string[]).includes(value)
