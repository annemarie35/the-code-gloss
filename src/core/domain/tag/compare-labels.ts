const codeOrder = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

export const compareLabels = (a: string, b: string): number =>
    a.localeCompare(b, 'fr', { sensitivity: 'base' }) || codeOrder(a, b)
