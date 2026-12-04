import type { NextConfig } from 'next'

const ContentSecurityPolicy = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval';
    style-src 'self' 'unsafe-inline';
    img-src 'self' data:;
    font-src 'self';
    connect-src 'self';
    frame-ancestors 'none';
    base-uri 'self';
    form-action 'self';
`
    .replace(/\s{2,}/g, ' ')
    .trim()

// Next matches the Origin's hostname against allowedDevOrigins, so a pasted URL
// ("http://333.333.3.333:3000/") would never match: keep only the hostname.
export const parseAllowedDevOrigins = (value: string | undefined): string[] =>
    (value ?? '')
        .split(',')
        .map((origin) =>
            origin
                .trim()
                .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
                .replace(/\/.*$/, '')
                .replace(/:\d+$/, '')
        )
        .filter(Boolean)

// Hostnames (e.g. a LAN IP to test from a phone) allowed to reach the dev server, comma-separated.
// Set in .envrc so the local network address is never committed.
const allowedDevOrigins = parseAllowedDevOrigins(process.env.ALLOWED_DEV_ORIGINS)

const nextConfig: NextConfig = {
    output: 'standalone',
    poweredByHeader: false,
    agentRules: false,
    allowedDevOrigins,
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value: ContentSecurityPolicy
                    },
                    {
                        key: 'Strict-Transport-Security',
                        value: 'max-age=63072000; includeSubDomains; preload'
                    }
                ]
            }
        ]
    }
}

export default nextConfig
