const NUL = '\u0000'

export const characterCount = (text: string): number => [...text].length

export const hasNul = (text: string): boolean => text.includes(NUL)
