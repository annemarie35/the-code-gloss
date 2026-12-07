import { GloseComplete } from '@/src/core/domain/models/Glose'
import { GloseRepository } from '@/src/core/ports/glose-repository'

type Deps = { gloseRepository: GloseRepository }

export const listGloses =
    ({ gloseRepository }: Deps) =>
    async (): Promise<GloseComplete[]> =>
        gloseRepository.findAll()
