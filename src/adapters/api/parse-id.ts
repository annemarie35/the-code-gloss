import * as z from 'zod/v4'

const idSchema = z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int32())

export const parseId = (raw: string | string[] | undefined): number | null => {
    const result = idSchema.safeParse(raw)
    return result.success ? result.data : null
}
