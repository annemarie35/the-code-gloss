export const normalizeTags = (tags: string | null | undefined): string =>
    [
        ...new Set(
            (tags ?? '')
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean)
        )
    ].join(', ')
