import { useId } from 'react'
import { MEDIA_TYPES, mediaTypeLabel } from '@/src/core/domain/food/MediaType'
import { MediaTypeFilter as Filter } from '@/src/core/domain/food/filter-by-media-type'

type MediaTypeFilterProps = {
    selected: Filter
    onChange: (filter: Filter) => void
}

const CHOICES: { value: Filter; label: string }[] = [
    { value: 'ALL', label: 'Tous' },
    ...MEDIA_TYPES.map((mediaType) => ({ value: mediaType, label: mediaTypeLabel(mediaType) }))
]

export default function MediaTypeFilter({ selected, onChange }: MediaTypeFilterProps) {
    const id = useId()

    return (
        <fieldset className="my-4">
            <legend className="mb-2 font-medium text-gray-800">Type de média</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
                {CHOICES.map(({ value, label }) => (
                    <div key={value} className="flex items-center gap-2 min-h-6">
                        <input
                            type="radio"
                            id={`${id}-${value}`}
                            name="media-type-filter"
                            value={value}
                            checked={selected === value}
                            onChange={() => onChange(value)}
                            className="size-5 accent-[#C4338E]"
                        />
                        <label htmlFor={`${id}-${value}`}>{label}</label>
                    </div>
                ))}
            </div>
        </fieldset>
    )
}
