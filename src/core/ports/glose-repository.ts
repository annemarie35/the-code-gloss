import { GloseComplete } from '@/src/core/domain/models/Glose'

export interface GloseRepository {
    /** Every glose; filtering happens in the use case (ADR 002). */
    findAll(): Promise<GloseComplete[]>
}
