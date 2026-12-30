import { LabelledItem } from '@/src/core/domain/tag/LabelledItem'

export interface LabelledItemReader {
    findAll(): Promise<LabelledItem[]>
}
