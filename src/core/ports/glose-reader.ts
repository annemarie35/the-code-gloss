import { GloseComplete } from '@/src/core/domain/models/Glose'

export interface GloseReader {
    /** Every glose; filtering happens in the use case (ADR 002). */
    findAll(): Promise<GloseComplete[]>
}
