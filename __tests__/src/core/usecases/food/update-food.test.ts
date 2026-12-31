import { describe, expect, it } from 'vitest'
import { updateFood } from '@/src/core/usecases/food/update-food'
import {
    foodItemNotFound,
    invalidFoodItem,
    invalidThumbnail,
    thumbnailUnavailable
} from '@/src/core/domain/food/food-errors'
import { err, ok } from '@/src/core/shared/result'
import { aFoodItem, aThumbnail, inMemoryFoodRepository } from '@/__tests__/fakes/in-memory-food-repository'
import { fakeThumbnailFetcher } from '@/__tests__/fakes/fake-thumbnail-fetcher'
import { fixedClock } from '@/__tests__/fakes/fixed-clock'

const NOW = new Date('2026-12-30T10:00:00.000Z')
const IMAGE_URL = 'https://martinfowler.com/new.png'
const OLD_THUMBNAIL = aThumbnail({ contentType: 'image/gif', bytes: new Uint8Array([0x47, 0x49, 0x46]) })
const NEW_THUMBNAIL = aThumbnail()
const EXISTING = aFoodItem({ id: 7 })
const INPUT = {
    title: 'TDD is dead. Long live testing.',
    url: 'https://dhh.dk/2014/tdd-is-dead-long-live-testing.html',
    author: 'David Heinemeier Hansson',
    mediaType: 'ARTICLE',
    tags: 'TDD',
    themes: ['TEST', 'CRAFT']
}
const REVISED = {
    ...EXISTING,
    title: 'TDD is dead. Long live testing.',
    url: 'https://dhh.dk/2014/tdd-is-dead-long-live-testing.html',
    description: null,
    author: 'David Heinemeier Hansson',
    mediaType: 'ARTICLE',
    tags: 'TDD',
    themes: ['TEST', 'CRAFT'],
    updatedAt: NOW
}

const setup = (fetcher = fakeThumbnailFetcher({ [IMAGE_URL]: NEW_THUMBNAIL })) => {
    const foodRepository = inMemoryFoodRepository([EXISTING], { 7: OLD_THUMBNAIL })
    const update = updateFood({ foodRepository, thumbnailFetcher: fetcher, clock: fixedClock(NOW) })
    return { foodRepository, fetcher, update }
}

describe('updateFood', () => {
    it('should revise the fields, keep the creation date and date the change now', async () => {
        const { foodRepository, update } = setup()

        expect(await update(7, INPUT)).toEqual(ok({ ...REVISED, hasThumbnail: true }))
        expect(await foodRepository.findById(7)).toEqual({ ...REVISED, hasThumbnail: true })
    })

    it('should keep the thumbnail when no new address is given', async () => {
        const { foodRepository, fetcher, update } = setup()

        await update(7, { ...INPUT, thumbnailUrl: '  ' })

        expect(await foodRepository.findThumbnail(7)).toEqual(OLD_THUMBNAIL)
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should replace the thumbnail with the one copied from a new address', async () => {
        const { foodRepository, update } = setup()

        expect(await update(7, { ...INPUT, thumbnailUrl: IMAGE_URL })).toEqual(ok({ ...REVISED, hasThumbnail: true }))
        expect(await foodRepository.findThumbnail(7)).toEqual(NEW_THUMBNAIL)
    })

    it('should remove the thumbnail when asked', async () => {
        const { foodRepository, update } = setup()

        expect(await update(7, { ...INPUT, removeThumbnail: true })).toEqual(ok({ ...REVISED, hasThumbnail: false }))
        expect(await foodRepository.findThumbnail(7)).toBeNull()
    })

    it('should take a new address over the removal', async () => {
        const { foodRepository, update } = setup()

        await update(7, { ...INPUT, thumbnailUrl: IMAGE_URL, removeThumbnail: true })

        expect(await foodRepository.findThumbnail(7)).toEqual(NEW_THUMBNAIL)
    })

    it('should tell an unknown id, and fetch nothing', async () => {
        const { fetcher, update } = setup()

        expect(await update(8, { ...INPUT, thumbnailUrl: IMAGE_URL })).toEqual(err(foodItemNotFound(8)))
        expect(fetcher.fetchedUrls).toEqual([])
    })

    it('should change nothing when the fields are invalid', async () => {
        const { foodRepository, update } = setup()

        expect(await update(7, { ...INPUT, url: 'ftp://example.com' })).toEqual(
            err(invalidFoodItem('Le lien doit commencer par http:// ou https://'))
        )
        expect(await foodRepository.findById(7)).toEqual({ ...EXISTING, hasThumbnail: true })
    })

    it('should change nothing when the thumbnail address is invalid', async () => {
        const { foodRepository, update } = setup()

        expect(await update(7, { ...INPUT, thumbnailUrl: 'pas une adresse' })).toEqual(
            err(invalidThumbnail("L'adresse de la miniature est invalide"))
        )
        expect(await foodRepository.findById(7)).toEqual({ ...EXISTING, hasThumbnail: true })
    })

    it('should change nothing when the new thumbnail cannot be copied', async () => {
        const failure = thumbnailUnavailable(IMAGE_URL, 'délai dépassé')
        const { foodRepository, update } = setup(fakeThumbnailFetcher({ [IMAGE_URL]: failure }))

        expect(await update(7, { ...INPUT, thumbnailUrl: IMAGE_URL })).toEqual(err(failure))
        expect(await foodRepository.findById(7)).toEqual({ ...EXISTING, hasThumbnail: true })
        expect(await foodRepository.findThumbnail(7)).toEqual(OLD_THUMBNAIL)
    })

    it('should tell an id deleted while the thumbnail was copied', async () => {
        const { foodRepository } = setup()
        const slowFetcher = fakeThumbnailFetcher({ [IMAGE_URL]: NEW_THUMBNAIL })
        const deletingFetcher = {
            async fetch(url: string) {
                await foodRepository.delete(7)
                return slowFetcher.fetch(url)
            }
        }
        const updateWhileDeleting = updateFood({
            foodRepository,
            thumbnailFetcher: deletingFetcher,
            clock: fixedClock(NOW)
        })

        expect(await updateWhileDeleting(7, { ...INPUT, thumbnailUrl: IMAGE_URL })).toEqual(err(foodItemNotFound(7)))
    })
})
