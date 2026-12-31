import { useId } from 'react'
import { TagCloudFilter as Filter } from '@/src/core/domain/tag/TagCloud'

type TagCloudFilterProps = {
    selected: Filter
    onChange: (filter: Filter) => void
}

const CHOICES: { value: Filter; label: string }[] = [
    { value: 'all', label: 'Tags and themes' },
    { value: 'tags', label: 'Tags' },
    { value: 'themes', label: 'Themes' }
]

export default function TagCloudFilter({ selected, onChange }: TagCloudFilterProps) {
    const id = useId()

    return (
        <fieldset className="my-4">
            <legend className="mb-2 font-medium text-gray-800">Afficher</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
                {CHOICES.map(({ value, label }) => (
                    <div key={value} className="flex items-center gap-2 min-h-6">
                        <input
                            type="radio"
                            id={`${id}-${value}`}
                            name="tag-cloud-filter"
                            value={value}
                            checked={selected === value}
                            onChange={() => onChange(value)}
                            className="accent-[#C4338E]"
                        />
                        <label htmlFor={`${id}-${value}`}>{label}</label>
                    </div>
                ))}
            </div>
        </fieldset>
    )
}
