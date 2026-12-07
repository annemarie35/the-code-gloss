import { describe, expect, it } from 'vitest'
import { poolConfig } from '@/infra/database/connectionPool'

describe('Vitest config', () => {
    it('should point the unit tests at a database that does not exist, whatever the shell exports', () => {
        expect(poolConfig(process.env)).toMatchObject({
            connectionString: 'postgresql://unit-tests@127.0.0.1:1/no-database-in-unit-tests'
        })
    })
})
