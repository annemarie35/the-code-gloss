// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { poolConfig } from '@/infra/database/connectionPool'

const poolSettings = {
    application_name: 'code-gloss',
    max: 6,
    idleTimeoutMillis: 0,
    connectionTimeoutMillis: 0,
    allowExitOnIdle: false
}

describe('poolConfig', () => {
    it('should connect with the POSTGRESQL_* variables when DATABASE_URL is not set', () => {
        const config = poolConfig({
            POSTGRESQL_HOST: 'localhost',
            POSTGRESQL_PORT: '5432',
            POSTGRESQL_DATABASE: 'postgres',
            POSTGRESQL_USERNAME: 'username',
            POSTGRESQL_PASSWORD: 'password'
        })

        expect(config).toEqual({
            host: 'localhost',
            port: 5432,
            database: 'postgres',
            user: 'username',
            password: 'password',
            ...poolSettings
        })
    })

    it('should connect with DATABASE_URL alone when it is set, its sslmode included', () => {
        const url = 'postgres://fly-user:secret@direct.abc.flympg.net:5432/fly-db?sslmode=require'

        const config = poolConfig({ DATABASE_URL: url, POSTGRESQL_HOST: 'localhost', POSTGRESQL_PORT: '5432' })

        expect(config).toEqual({ connectionString: url, ...poolSettings })
    })

    it('should ignore an empty DATABASE_URL', () => {
        const config = poolConfig({ DATABASE_URL: '', POSTGRESQL_HOST: 'localhost', POSTGRESQL_PORT: '5432' })

        expect(config).toMatchObject({ host: 'localhost', port: 5432 })
        expect(config).not.toHaveProperty('connectionString')
    })
})
