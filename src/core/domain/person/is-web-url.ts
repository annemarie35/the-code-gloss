const WEB_ADDRESS_START = /^https?:\/\//i

export const isWebUrl = (text: string): boolean => {
    if (!WEB_ADDRESS_START.test(text)) return false
    try {
        new URL(text)
        return true
    } catch {
        return false
    }
}
