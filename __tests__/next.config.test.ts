import { describe, expect, it } from 'vitest'
import nextConfig, { parseAllowedDevOrigins } from '@/next.config'

describe('Next config', () => {
    it('should build a standalone server for the deployment image', () => {
        expect(nextConfig.output).toBe('standalone')
    })

    describe('parseAllowedDevOrigins', () => {
        it('should return no origin when the variable is unset', () => {
            expect(parseAllowedDevOrigins(undefined)).toEqual([])
        })

        it('should return no origin for an empty string', () => {
            expect(parseAllowedDevOrigins('')).toEqual([])
        })

        it('should trim spaces around each hostname', () => {
            expect(parseAllowedDevOrigins(' 333.333.3.333 , my-laptop.local ')).toEqual([
                '333.333.3.333',
                'my-laptop.local'
            ])
        })

        it('should ignore extra commas', () => {
            expect(parseAllowedDevOrigins(',333.333.3.333,, ,')).toEqual(['333.333.3.333'])
        })

        it.each([
            ['http://333.333.3.333:3000', '333.333.3.333'],
            ['https://my-laptop.local', 'my-laptop.local'],
            ['333.333.3.333:3000', '333.333.3.333'],
            ['http://333.333.3.333:3000/', '333.333.3.333']
        ])('should keep only the hostname of %s', (value, hostname) => {
            expect(parseAllowedDevOrigins(value)).toEqual([hostname])
        })

        it('should keep wildcard subdomain patterns', () => {
            expect(parseAllowedDevOrigins('*.local-origin.dev')).toEqual(['*.local-origin.dev'])
        })
    })
})
