type Entry = {
    count: number
    resetAt: number
}

const SWEEP_INTERVAL_MS = 60_000

const store = new Map<string, Entry>()
let nextSweepAt = 0

function sweepExpired(now: number): void {
    if (now < nextSweepAt) return
    for (const [key, entry] of store) {
        if (now > entry.resetAt) store.delete(key)
    }
    nextSweepAt = now + SWEEP_INTERVAL_MS
}

export function trackedKeyCountForTests(): number {
    return store.size
}

/**
 * Returns true if the request is allowed, false if the rate limit is exceeded.
 * Uses a fixed window per IP address.
 */
export function rateLimit(ip: string, limit: number, windowMs: number): boolean {
    const now = Date.now()
    sweepExpired(now)
    const entry = store.get(ip)

    if (!entry || now > entry.resetAt) {
        store.set(ip, { count: 1, resetAt: now + windowMs })
        return true
    }

    if (entry.count >= limit) {
        return false
    }

    entry.count++
    return true
}

export function getIp(
    req: {
        headers: Record<string, string | string[] | undefined>
        socket: { remoteAddress?: string }
    },
    clientIpHeader: string | undefined = process.env.CLIENT_IP_HEADER
): string {
    const value = clientIpHeader ? req.headers[clientIpHeader.toLowerCase()] : undefined
    if (typeof value === 'string' && value.trim()) return value.trim()
    return req.socket.remoteAddress ?? 'unknown'
}
