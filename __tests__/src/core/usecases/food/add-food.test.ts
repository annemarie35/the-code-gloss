import { describe, expect, it } from 'vitest'
import { addFood } from '@/src/core/usecases/food/add-food'
import { invalidFoodItem, invalidThumbnail, thumbnailUnavailable } from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'
import { aThumbnail, inMemoryFoodRepository } from '@/__tests__/fakes/in-memory-food-repository'
import { fakeThumbnailFetcher } from '@/__tests__/fakes/fake-thumbnail-fetcher'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

const NOW = new Date('2026-12-30T10:00:00.000Z')
const IMAGE_URL = 'https://martinfowler.com/tdd.png'
const INPUT = {
    title: 'Is TDD dead?',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    mediaType: 'VIDEO',
    themes: ['TEST']
}
const ADDED = {
    id: 1,
    title: 'Is TDD dead?',
    url: 'https://martinfowler.com/articles/is-tdd-dead/',
    description: null,
    author: null,
    mediaType: 'VIDEO',
    tags: null,
    themes: ['TEST'],
    createdAt: NOW,
    updatedAt: NOW
}

const setup = (fetcher = fakeThumbnailFetcher({ [IMAGE_URL]: aThumbnail() })) => {
    const foodRepository = inMemoryFoodRepository()
    const add = addFood({ foodRepository, thumbnailFetcher: fetcher, clock: fixedClock(NOW) })
    return { foodRepository, fetcher, add }
}

describe('addFood', () => {
    it('should save a food item without a thumbnail, dated now', async () => {
        const { foodRepository, fetcher, add } = setup()

        expect(await add(INPUT)).toEqual(ok({ ...ADDED, hasThumbnail: false }))
        expect(await foodRepository.findAll()).toEqual([{ ...ADDED, hasThumbnail: false }])
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should save the thumbnail copied from its address', async () => {
        const { foodRepository, add } = setup()

        expect(await add({ ...INPUT, thumbnailUrl: ` ${IMAGE_URL} ` })).toEqual(ok({ ...ADDED, hasThumbnail: true }))
        expect(await foodRepository.findThumbnail(1)).toEqual(aThumbnail())
    })

    it('should save nothing when the food item is invalid, and fetch nothing', async () => {
        const { foodRepository, fetcher, add } = setup()

        expect(await add({ ...INPUT, title: ' ', thumbnailUrl: IMAGE_URL })).toEqual(
            err(invalidFoodItem('Le titre est obligatoire'))
        )
        expect(await foodRepository.findAll()).toEqual([])
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should save nothing when the thumbnail address is not http or https', async () => {
        const { foodRepository, fetcher, add } = setup()

        expect(await add({ ...INPUT, thumbnailUrl: 'file:///etc/passwd' })).toEqual(
            err(invalidThumbnail("L'adresse de la miniature doit commencer par http:// ou https://"))
        )
        expect(await foodRepository.findAll()).toEqual([])
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it.each([
        invalidThumbnail("La miniature n'est pas une image PNG, JPEG, WebP ou GIF"),
        thumbnailUnavailable(IMAGE_URL, 'HTTP 404')
    ])('should save nothing when the thumbnail cannot be copied ($kind)', async (failure) => {
        const { foodRepository, add } = setup(fakeThumbnailFetcher({ [IMAGE_URL]: failure }))

        expect(await add({ ...INPUT, thumbnailUrl: IMAGE_URL })).toEqual(err(failure))
        expect(await foodRepository.findAll()).toEqual([])
    })
})
