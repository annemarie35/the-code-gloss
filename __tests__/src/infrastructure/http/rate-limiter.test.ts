import { describe, it, expect, vi, afterEach } from 'vitest'
import { rateLimit, getIp } from '@/src/infrastructure/http/rate-limiter'

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
})

describe('rateLimit', () => {
    it('allows requests within the limit', () => {
        expect(rateLimit('ip-allow-1', 3, 60_000)).toBe(true)
        expect(rateLimit('ip-allow-1', 3, 60_000)).toBe(true)
        expect(rateLimit('ip-allow-1', 3, 60_000)).toBe(true)
    })

    it('blocks the request that exceeds the limit', () => {
        rateLimit('ip-block-1', 2, 60_000)
        rateLimit('ip-block-1', 2, 60_000)
        expect(rateLimit('ip-block-1', 2, 60_000)).toBe(false)
    })

    it('continues blocking while the window has not expired', () => {
        rateLimit('ip-block-2', 1, 60_000)
        expect(rateLimit('ip-block-2', 1, 60_000)).toBe(false)
        expect(rateLimit('ip-block-2', 1, 60_000)).toBe(false)
    })

    it('resets the counter after the window expires', () => {
        vi.useFakeTimers()
        rateLimit('ip-reset-1', 1, 1_000)
        expect(rateLimit('ip-reset-1', 1, 1_000)).toBe(false)
        vi.advanceTimersByTime(1_001)
        expect(rateLimit('ip-reset-1', 1, 1_000)).toBe(true)
    })

    it('tracks different IPs independently', () => {
        rateLimit('ip-a', 1, 60_000)
        expect(rateLimit('ip-a', 1, 60_000)).toBe(false)
        expect(rateLimit('ip-b', 1, 60_000)).toBe(true)
    })
})

describe('rateLimit memory', () => {
    const freshRateLimiter = async () => {
        vi.resetModules()
        return import('@/src/infrastructure/http/rate-limiter')
    }

    it('should forget the expired entries on a later call', async () => {
        vi.useFakeTimers()
        const limiter = await freshRateLimiter()
        limiter.rateLimit('ip-old-1', 5, 1_000)
        limiter.rateLimit('ip-old-2', 5, 1_000)

        vi.advanceTimersByTime(60_001)
        limiter.rateLimit('ip-new', 5, 1_000)

        expect(limiter.trackedKeyCountForTests()).toBe(1)
    })

    it('should keep the entries whose window is still open', async () => {
        vi.useFakeTimers()
        const limiter = await freshRateLimiter()
        limiter.rateLimit('ip-short', 1, 1_000)
        limiter.rateLimit('ip-long', 1, 120_000)

        vi.advanceTimersByTime(60_001)
        limiter.rateLimit('ip-new', 1, 1_000)

        expect(limiter.trackedKeyCountForTests()).toBe(2)
        expect(limiter.rateLimit('ip-long', 1, 120_000)).toBe(false)
    })

    it('should not scan the entries again before the sweep interval', async () => {
        vi.useFakeTimers()
        const limiter = await freshRateLimiter()
        limiter.rateLimit('ip-first', 5, 1_000)
        limiter.rateLimit('ip-old', 5, 1_000)

        vi.advanceTimersByTime(30_000)
        limiter.rateLimit('ip-new', 5, 1_000)

        expect(limiter.trackedKeyCountForTests()).toBe(3)
    })
})

describe('getIp', () => {
    const forged = { 'x-forwarded-for': '1.2.3.4', 'fly-client-ip': '5.6.7.8' }

    it('should use the socket address and ignore forwarded headers when no client ip header is configured', () => {
        const req = { headers: forged, socket: { remoteAddress: '9.9.9.9' } }

        expect(getIp(req, undefined)).toBe('9.9.9.9')
    })

    it('should give the same address for two forged x-forwarded-for from one socket', () => {
        const socket = { remoteAddress: '9.9.9.9' }

        expect(getIp({ headers: { 'x-forwarded-for': '1.1.1.1' }, socket }, undefined)).toBe(
            getIp({ headers: { 'x-forwarded-for': '2.2.2.2' }, socket }, undefined)
        )
    })

    it('should read the configured client ip header, whatever its case', () => {
        const req = { headers: forged, socket: { remoteAddress: '9.9.9.9' } }

        expect(getIp(req, 'Fly-Client-IP')).toBe('5.6.7.8')
    })

    it('should never read x-forwarded-for when another header is configured', () => {
        const req = { headers: { 'x-forwarded-for': '1.2.3.4' }, socket: { remoteAddress: '9.9.9.9' } }

        expect(getIp(req, 'fly-client-ip')).toBe('9.9.9.9')
    })

    it('should fall back to the socket address when the configured header is empty', () => {
        const req = { headers: { 'fly-client-ip': '  ' }, socket: { remoteAddress: '9.9.9.9' } }

        expect(getIp(req, 'fly-client-ip')).toBe('9.9.9.9')
    })

    it('should read CLIENT_IP_HEADER from the environment by default', () => {
        vi.stubEnv('CLIENT_IP_HEADER', 'fly-client-ip')
        const req = { headers: forged, socket: { remoteAddress: '9.9.9.9' } }

        expect(getIp(req)).toBe('5.6.7.8')
    })

    it('should return "unknown" when no address can be determined', () => {
        const req = { headers: {}, socket: {} }

        expect(getIp(req, undefined)).toBe('unknown')
    })
})
