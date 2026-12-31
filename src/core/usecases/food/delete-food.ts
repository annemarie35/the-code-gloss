import { FoodRepository } from '@/src/core/ports/food-repository'

type Deps = { foodRepository: FoodRepository }

export const deleteFood =
    ({ foodRepository }: Deps) =>
    async (id: number): Promise<void> => {
        await foodRepository.delete(id)
    }
