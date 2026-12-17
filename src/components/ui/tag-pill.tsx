type TagPillProps = {
    name: string
    color: string
}

export function TagPill({ name, color }: TagPillProps) {
    return <span className={`${color} text-white text-xs px-2 py-1 rounded-full`}>{name}</span>
}
