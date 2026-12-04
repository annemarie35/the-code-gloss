import { readFileSync } from 'node:fs'
import { pgConnectionPool } from '../connectionPool.ts'

const migrations = readFileSync(new URL('./migrations.sql', import.meta.url), 'utf-8')

try {
    await pgConnectionPool.query(migrations)
    console.log('[code-gloss migrate] migrations applied')
} catch (error) {
    console.error('[code-gloss migrate] migrations failed', error)
    process.exitCode = 1
} finally {
    await pgConnectionPool.end()
}
