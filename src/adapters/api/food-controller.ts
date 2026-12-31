import type { NextApiRequest, NextApiResponse } from 'next'
import * as z from 'zod/v4'
import { FoodItem } from '@/src/core/domain/food/FoodItem'
import { FoodError, FoodItemNotFound, InvalidFoodItem, ThumbnailError } from '@/src/core/domain/food/food-errors'
import { Thumbnail } from '@/src/core/domain/food/thumbnail'
import { AddFoodInput } from '@/src/core/usecases/food/add-food'
import { UpdateFoodInput } from '@/src/core/usecases/food/update-food'
import { Result } from '@/src/core/shared/result'
import { toFoodItemDto } from '@/src/adapters/presenters/food-presenter'
import { foodErrorStatus } from '@/src/adapters/api/food-error-status'
import { orInternalError } from '@/src/adapters/api/or-internal-error'
import { parseBody } from '@/src/adapters/api/parse-body'
import { parseId } from '@/src/adapters/api/parse-id'

type Deps = {
    listFood: () => Promise<FoodItem[]>
    addFood: (input: AddFoodInput) => Promise<Result<FoodItem, InvalidFoodItem | ThumbnailError>>
    updateFood: (id: number, input: UpdateFoodInput) => Promise<Result<FoodItem, FoodError>>
    deleteFood: (id: number) => Promise<void>
    readFoodThumbnail: (id: number) => Promise<Result<Thumbnail, FoodItemNotFound>>
}

const LOG_PREFIX = '[code-gloss food-controller]'
const INVALID_ID = 'Identifiant de lien invalide'

const addFoodSchema = z.object({
    title: z.string().nullish(),
    url: z.string().nullish(),
    description: z.string().nullish(),
    author: z.string().nullish(),
    mediaType: z.string().nullish(),
    tags: z.string().nullish(),
    themes: z.array(z.string()).nullish(),
    thumbnailUrl: z.string().nullish()
}) satisfies z.ZodType<AddFoodInput>

const updateFoodSchema = addFoodSchema.extend({
    removeThumbnail: z.boolean().nullish()
}) satisfies z.ZodType<UpdateFoodInput>

const invalidRequest = (res: NextApiResponse, error: string) => res.status(400).json({ error, code: 'invalid-request' })

const foodError = (res: NextApiResponse, error: FoodError) => {
    if (error.kind === 'thumbnail-unavailable') console.warn(`${LOG_PREFIX} ${error.message} (${error.reason})`)
    return res.status(foodErrorStatus[error.kind]).json({ error: error.message, code: error.kind })
}

export const foodController = ({ listFood, addFood, updateFood, deleteFood, readFoodThumbnail }: Deps) => ({
    list: (_req: NextApiRequest, res: NextApiResponse) =>
        orInternalError(res, LOG_PREFIX, async () => {
            const food = await listFood()
            return res.status(200).json({ message: 'Voici vos liens', food: food.map(toFoodItemDto) })
        }),

    add: (req: NextApiRequest, res: NextApiResponse) => {
        const input = parseBody(addFoodSchema, req.body)
        if (!input.ok) return invalidRequest(res, input.error.message)
        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await addFood(input.value)
            if (!result.ok) return foodError(res, result.error)
            return res.status(201).json({ message: 'Lien ajouté avec succès', food: toFoodItemDto(result.value) })
        })
    },

    update: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, INVALID_ID)
        const input = parseBody(updateFoodSchema, req.body)
        if (!input.ok) return invalidRequest(res, input.error.message)
        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await updateFood(id, input.value)
            if (!result.ok) return foodError(res, result.error)
            return res.status(200).json({ message: 'Lien modifié avec succès', food: toFoodItemDto(result.value) })
        })
    },

    delete: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, INVALID_ID)
        return orInternalError(res, LOG_PREFIX, async () => {
            await deleteFood(id)
            return res.status(200).json({ message: 'Lien supprimé avec succès' })
        })
    },

    thumbnail: (req: NextApiRequest, res: NextApiResponse) => {
        const id = parseId(req.query.id)
        if (id === null) return invalidRequest(res, INVALID_ID)
        return orInternalError(res, LOG_PREFIX, async () => {
            const result = await readFoodThumbnail(id)
            if (!result.ok) return foodError(res, result.error)
            const bytes = Buffer.from(result.value.bytes)
            res.setHeader('Content-Type', result.value.contentType)
            res.setHeader('Content-Length', bytes.length)
            res.setHeader('X-Content-Type-Options', 'nosniff')
            res.setHeader('Content-Security-Policy', "default-src 'none'")
            res.setHeader('Cache-Control', 'private, max-age=31536000, immutable')
            return res.status(200).send(bytes)
        })
    }
})
