import { describe, expect, it } from 'vitest'
import { imageContentType } from '@/src/infrastructure/thumbnail/image-signature'

const bytes = (...values: (number | string)[]) =>
    new Uint8Array(values.flatMap((value) => (typeof value === 'string' ? [...Buffer.from(value, 'latin1')] : [value])))

describe('imageContentType', () => {
    it.each([
        ['a PNG', bytes(0x89, 'PNG', 0x0d, 0x0a, 0x1a, 0x0a, 0x00), 'image/png'],
        ['a JPEG', bytes(0xff, 0xd8, 0xff, 0xe0, 0x00), 'image/jpeg'],
        ['a GIF 87a', bytes('GIF87a', 0x01), 'image/gif'],
        ['a GIF 89a', bytes('GIF89a', 0x01), 'image/gif'],
        ['a WebP', bytes('RIFF', 0x24, 0x00, 0x00, 0x00, 'WEBPVP8 '), 'image/webp']
    ])('should recognize %s from its first bytes', (_name, image, contentType) => {
        expect(imageContentType(image)).toBe(contentType)
    })

    it.each([
        ['an SVG', bytes('<svg xmlns="http://www.w3.org/2000/svg"></svg>')],
        ['an SVG behind an XML declaration', bytes('<?xml version="1.0"?><svg></svg>')],
        ['an HTML page', bytes('<!DOCTYPE html><html></html>')],
        ['a RIFF that is not a WebP', bytes('RIFF', 0x24, 0x00, 0x00, 0x00, 'WAVEfmt ')],
        ['a truncated PNG', bytes(0x89, 'PNG')],
        ['a truncated WebP', bytes('RIFF', 0x24, 0x00, 0x00, 0x00, 'WEB')],
        ['an empty file', bytes()]
    ])('should refuse %s', (_name, content) => {
        expect(imageContentType(content)).toBeNull()
    })
})
