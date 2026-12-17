import { GloseComplete } from '@/src/core/domain/models/Glose'
import { NewGlose } from '@/src/core/domain/glose/NewGlose'

export interface GloseRepository {
    findAll(): Promise<GloseComplete[]>
    findById(id: number): Promise<GloseComplete | null>
    save(glose: NewGlose): Promise<GloseComplete>
}
