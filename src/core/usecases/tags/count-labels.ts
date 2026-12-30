import { countLabels as countLabelsOf } from '@/src/core/domain/tag/count-labels'
import { TagCloud } from '@/src/core/domain/tag/TagCloud'
import { LabelledItemReader } from '@/src/core/ports/labelled-item-reader'

type Deps = { labelledItemReader: LabelledItemReader }

export const countLabels =
    ({ labelledItemReader }: Deps) =>
    async (): Promise<TagCloud> =>
        countLabelsOf(await labelledItemReader.findAll())
