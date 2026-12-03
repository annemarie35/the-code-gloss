import { Clock } from '@/src/core/ports/clock'

export const fixedClock = (date: Date): Clock => ({ now: () => date })
