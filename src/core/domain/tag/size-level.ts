export type SizeLevel = 1 | 2 | 3 | 4 | 5

const LARGEST_LEVEL = 5

export const sizeLevel = (count: number, max: number): SizeLevel => {
    if (max <= 1 || count <= 1) return 1
    const level = 1 + Math.round(((LARGEST_LEVEL - 1) * Math.log(count)) / Math.log(max))
    return Math.min(level, LARGEST_LEVEL) as SizeLevel
}
