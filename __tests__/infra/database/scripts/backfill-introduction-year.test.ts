// @vitest-environment node
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import pkg from 'pg'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const { Pool } = pkg

const read = (path: string) => readFileSync(resolve(path), 'utf-8')
const BACKFILL = read('infra/database/scripts/backfill-introduction-year.sql')
const seededGloses: { title: string; introduction_year: number | null }[] = JSON.parse(
    read('infra/database/seeds/seeds.json')
).gloses

const yearsByTitle = (rows: { title: string; introduction_year: number | null }[]) =>
    Object.fromEntries(rows.map(({ title, introduction_year }) => [title, introduction_year]))

describe('backfill-introduction-year.sql', () => {
    let container: StartedPostgreSqlContainer
    let pool: InstanceType<typeof Pool>

    beforeAll(async () => {
        container = await new PostgreSqlContainer('postgres:16-alpine').start()
        pool = new Pool({ connectionString: container.getConnectionUri() })
        await pool.query(read('infra/database/scripts/migrations.sql'))
    }, 120_000)

    beforeEach(async () => {
        await pool.query('TRUNCATE gloses, feed_subscriptions RESTART IDENTITY')
        await pool.query(read('infra/database/seeds/gloses_seeds.sql'))
        await pool.query('UPDATE gloses SET introduction_year = NULL')
    })

    afterAll(async () => {
        await pool?.end()
        await container?.stop()
    })

    it('should give the gloses already in the database the years of the seeds', async () => {
        await pool.query(BACKFILL)

        const { rows } = await pool.query('SELECT title, introduction_year FROM gloses')
        expect(yearsByTitle(rows)).toEqual(yearsByTitle(seededGloses))
    })

    it('should run again without changing anything', async () => {
        await pool.query(BACKFILL)
        const { rows: first } = await pool.query('SELECT title, introduction_year FROM gloses ORDER BY id')

        await pool.query(BACKFILL)

        const { rows: second } = await pool.query('SELECT title, introduction_year FROM gloses ORDER BY id')
        expect(second).toEqual(first)
    })

    it('should keep a year already set on a glose', async () => {
        await pool.query(`UPDATE gloses SET introduction_year = 1999 WHERE title = 'Coupling'`)

        await pool.query(BACKFILL)

        const { rows } = await pool.query(`SELECT introduction_year FROM gloses WHERE title = 'Coupling'`)
        expect(rows).toEqual([{ introduction_year: 1999 }])
    })

    it('should give every copy of a glose its year, when the seeds were loaded twice', async () => {
        await pool.query(read('infra/database/seeds/gloses_seeds.sql').split('-- Feed subscriptions')[0])
        await pool.query('UPDATE gloses SET introduction_year = NULL')

        await pool.query(BACKFILL)

        const { rows } = await pool.query(`SELECT introduction_year FROM gloses WHERE title = 'Coupling'`)
        expect(rows).toEqual([{ introduction_year: 1974 }, { introduction_year: 1974 }])
    })
})
