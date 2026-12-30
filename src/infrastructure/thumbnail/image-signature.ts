import { ThumbnailContentType } from '@/src/core/domain/food/thumbnail'

type Signature = { contentType: ThumbnailContentType; parts: { offset: number; bytes: number[] }[] }

const ascii = (text: string) => [...text].map((character) => character.charCodeAt(0))

const SIGNATURES: Signature[] = [
    { contentType: 'image/png', parts: [{ offset: 0, bytes: [0x89, ...ascii('PNG'), 0x0d, 0x0a, 0x1a, 0x0a] }] },
    { contentType: 'image/jpeg', parts: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }] },
    { contentType: 'image/gif', parts: [{ offset: 0, bytes: ascii('GIF87a') }] },
    { contentType: 'image/gif', parts: [{ offset: 0, bytes: ascii('GIF89a') }] },
    {
        contentType: 'image/webp',
        parts: [
            { offset: 0, bytes: ascii('RIFF') },
            { offset: 8, bytes: ascii('WEBP') }
        ]
    }
]

const matches = (content: Uint8Array, { parts }: Signature) =>
    parts.every(({ offset, bytes }) => bytes.every((byte, index) => content[offset + index] === byte))

export const imageContentType = (content: Uint8Array): ThumbnailContentType | null =>
    SIGNATURES.find((signature) => matches(content, signature))?.contentType ?? null
