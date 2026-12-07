const WEB_PROTOCOLS = ['http:', 'https:']

export const isWebUrl = (text: string): boolean => URL.canParse(text) && WEB_PROTOCOLS.includes(new URL(text).protocol)
