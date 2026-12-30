import { MediaType } from './MediaType'

export type MediaTypeFilter = MediaType | 'ALL'

export const filterByMediaType = <T extends { mediaType: MediaType }>(items: T[], filter: MediaTypeFilter): T[] =>
    filter === 'ALL' ? items : items.filter((item) => item.mediaType === filter)
