const WEB_PROTOCOLS = ['http:', 'https:']

export const isWebUrl = (text: string): boolean => {
    try {
        return WEB_PROTOCOLS.includes(new URL(text).protocol)
    } catch {
        return false
    }
}
