import type { NextApiResponse } from 'next'

export const orInternalError = async (res: NextApiResponse, logPrefix: string, run: () => Promise<void>) => {
    try {
        return await run()
    } catch (error) {
        console.error(logPrefix, error)
        return res.status(500).json({ error: 'Erreur interne' })
    }
}
