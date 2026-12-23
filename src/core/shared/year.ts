const EASTERNMOST_UTC_OFFSET_MS = 14 * 60 * 60 * 1000

export const latestYearOnEarth = (now: Date): number =>
    new Date(now.getTime() + EASTERNMOST_UTC_OFFSET_MS).getUTCFullYear()
