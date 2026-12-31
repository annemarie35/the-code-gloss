export const formatDate = (date: string, locale = 'fr-FR'): string => {
    return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    }).format(new Date(date))
}
