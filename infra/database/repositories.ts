import { SELECT_ALL } from '@/infra/database/sql_queries'

import { query } from '@/infra/database/connectionPool'
import type { QueryResultRow } from 'pg'

export const selectAllGloses = async (): Promise<QueryResultRow[]> => {
    const { rows } = await query(SELECT_ALL('public'), [])
    return rows
}

// TODO
// Move repositories from infrastructure folder, it is a port
