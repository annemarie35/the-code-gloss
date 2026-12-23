import { test as base } from '@playwright/test'

export { expect, type Page, type Response } from '@playwright/test'

export const CLIENT_IP_HEADER = 'x-e2e-client-ip'

export const test = base.extend({
    extraHTTPHeaders: async ({ extraHTTPHeaders }, use, testInfo) => {
        await use({
            ...extraHTTPHeaders,
            [CLIENT_IP_HEADER]: `e2e-${testInfo.testId}-${testInfo.repeatEachIndex}-${testInfo.retry}`
        })
    }
})
