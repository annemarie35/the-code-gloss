import { createGlose, GloseInput } from '@/src/core/domain/glose/NewGlose'
import { InvalidGlose } from '@/src/core/domain/glose/glose-errors'
import { GloseComplete } from '@/src/core/domain/models/Glose'
import { GloseRepository } from '@/src/core/ports/glose-repository'
import { Clock } from '@/src/core/ports/clock'
import { ok, Result } from '@/src/core/shared/result'

type Deps = { gloseRepository: GloseRepository; clock: Clock }

export const addGlose =
    ({ gloseRepository, clock }: Deps) =>
    async (input: GloseInput): Promise<Result<GloseComplete, InvalidGlose>> => {
        const created = createGlose(input, clock.now())

        if (!created.ok) return created

        return ok(await gloseRepository.save(created.value))
    }
