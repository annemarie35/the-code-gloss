import pkg from 'pg'
const { Pool } = pkg

type Env = Record<string, string | undefined>

const poolSettings = {
    application_name: 'code-gloss',
    max: 6,
    idleTimeoutMillis: 0,
    connectionTimeoutMillis: 0,
    allowExitOnIdle: false
}

export const poolConfig = (env: Env): pkg.PoolConfig =>
    env.DATABASE_URL
        ? { connectionString: env.DATABASE_URL, ...poolSettings }
        : {
              host: env.POSTGRESQL_HOST,
              port: Number(env.POSTGRESQL_PORT),
              database: env.POSTGRESQL_DATABASE,
              user: env.POSTGRESQL_USERNAME,
              password: env.POSTGRESQL_PASSWORD,
              ...poolSettings
          }

export const pgConnectionPool = new Pool(poolConfig(process.env))

export const query: PgPoolQuery = (queryTextOrConfig: string, values: unknown[]) =>
    pgConnectionPool.query(queryTextOrConfig, values)

export type PgPoolQuery = (sqlQuery: string, values: unknown[]) => Promise<pkg.QueryResult<pkg.QueryResultRow>>
