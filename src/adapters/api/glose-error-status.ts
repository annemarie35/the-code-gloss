import { GloseError } from '@/src/core/domain/glose/glose-errors'

export const gloseErrorStatus = {
    'invalid-glose': 400
} as const satisfies Record<GloseError['kind'], number>
