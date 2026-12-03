// kata-m3-rule
import { describe, it, expect, vi, afterEach } from 'vitest'
import pkg from 'pg'
import { selectAllGloses } from '@/infra/database/repositories'
import { query } from '@/infra/database/connectionPool'
import { SELECT_ALL } from '@/infra/database/sql_queries'

const mockQueryResult: pkg.QueryResult<pkg.QueryResultRow> = {
    rows: [],
    fields: [],
    command: 'INSERT',
    rowCount: 1,
    oid: 0
}

vi.mock('@/infra/database/connectionPool', () => ({
    query: vi.fn()
}))

const queryMock = vi.mocked(query)

describe('repositories', () => {
    afterEach(() => {
        vi.resetAllMocks()
    })

    describe('selectAllGloses', () => {
        it('should call query with SELECT_ALL', async () => {
            queryMock.mockResolvedValue({ ...mockQueryResult, rows: [], command: 'SELECT' })

            await selectAllGloses()

            expect(queryMock).toHaveBeenCalledOnce()
            expect(queryMock).toHaveBeenCalledWith(SELECT_ALL('public'), [])
        })

        it('should return rows from query result', async () => {
            const mockRows = [{ id: 1, title: 'Event sourcing', themes: ['DDD'] }]
            queryMock.mockResolvedValue({ ...mockQueryResult, rows: mockRows, command: 'SELECT' })

            const result = await selectAllGloses()

            expect(result).toEqual(mockRows)
        })
    })
})
