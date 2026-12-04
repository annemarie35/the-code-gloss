import { query } from '@/infra/database/connectionPool'
import { pgFeedSubscriptionRepository } from '@/src/infrastructure/postgres/pg-feed-subscription-repository'
import { systemClock } from '@/src/infrastructure/system-clock'
import { subscribeToFeed } from '@/src/core/usecases/feeds/subscribe-to-feed'
import { listFeedSubscriptions } from '@/src/core/usecases/feeds/list-feed-subscriptions'
import { unsubscribeFromFeed } from '@/src/core/usecases/feeds/unsubscribe-from-feed'
import { readFeed } from '@/src/core/usecases/feeds/read-feed'
import { httpFeedReader } from '@/src/infrastructure/rss/http-feed-reader'
import { allowingAddresses } from '@/src/infrastructure/rss/address-guard'
import { feedsController } from '@/src/adapters/api/feeds-controller'
import { pgGloseRepository } from '@/src/infrastructure/postgres/pg-glose-repository'
import { searchGloses } from '@/src/core/usecases/gloses/search-gloses'
import { addGlose } from '@/src/core/usecases/gloses/add-glose'
import { glosesController } from '@/src/adapters/api/gloses-controller'
// Type only: the Next routes import this module and must not load the MCP SDK
import type { McpDeps } from '@/src/adapters/mcp/create-mcp-server'

const feedSubscriptionRepository = pgFeedSubscriptionRepository(query)
const feedReader = httpFeedReader({
    isAllowedAddress: allowingAddresses(process.env.FEED_READER_ALLOWED_ADDRESSES)
})
const gloseRepository = pgGloseRepository(query)

export const container = {
    feedsController: feedsController({
        subscribeToFeed: subscribeToFeed({ feedSubscriptionRepository, clock: systemClock }),
        listFeedSubscriptions: listFeedSubscriptions({ feedSubscriptionRepository }),
        unsubscribeFromFeed: unsubscribeFromFeed({ feedSubscriptionRepository }),
        readFeed: readFeed({ feedSubscriptionRepository, feedReader })
    }),
    glosesController: glosesController({
        addGlose: addGlose({ gloseRepository, clock: systemClock })
    })
}

export const createMcpDeps = (): McpDeps => ({
    searchGloses: searchGloses({ gloseRepository }),
    listFeedSubscriptions: listFeedSubscriptions({ feedSubscriptionRepository }),
    readFeed: readFeed({ feedSubscriptionRepository, feedReader })
})
