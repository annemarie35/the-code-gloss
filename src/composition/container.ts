import { query } from '@/infra/database/connectionPool'
import { pgFeedSubscriptionRepository } from '@/src/infrastructure/postgres/pg-feed-subscription-repository'
import { systemClock } from '@/src/infrastructure/system-clock'
import { subscribeToFeed } from '@/src/core/usecases/feeds/subscribe-to-feed'
import { listFeedSubscriptions } from '@/src/core/usecases/feeds/list-feed-subscriptions'
import { unsubscribeFromFeed } from '@/src/core/usecases/feeds/unsubscribe-from-feed'
import { readFeed } from '@/src/core/usecases/feeds/read-feed'
import { httpFeedReader } from '@/src/infrastructure/rss/http-feed-reader'
import { allowingAddresses, parseAllowedAddresses } from '@/src/infrastructure/http/address-guard'
import { feedsController } from '@/src/adapters/api/feeds-controller'
import { pgGloseRepository } from '@/src/infrastructure/postgres/pg-glose-repository'
import { searchGloses } from '@/src/core/usecases/gloses/search-gloses'
import { addGlose } from '@/src/core/usecases/gloses/add-glose'
import { listGloses } from '@/src/core/usecases/gloses/list-gloses'
import { glosesController } from '@/src/adapters/api/gloses-controller'
import { pgPersonRepository } from '@/src/infrastructure/postgres/pg-person-repository'
import { listPeople } from '@/src/core/usecases/people/list-people'
import { addPerson } from '@/src/core/usecases/people/add-person'
import { deletePerson } from '@/src/core/usecases/people/delete-person'
import { peopleController } from '@/src/adapters/api/people-controller'
import { pgQuoteRepository } from '@/src/infrastructure/postgres/pg-quote-repository'
import { listQuotes } from '@/src/core/usecases/quotes/list-quotes'
import { addQuote } from '@/src/core/usecases/quotes/add-quote'
import { deleteQuote } from '@/src/core/usecases/quotes/delete-quote'
import { quotesController } from '@/src/adapters/api/quotes-controller'
import { pgLabelledItemReader } from '@/src/infrastructure/postgres/pg-labelled-item-reader'
import { countLabels } from '@/src/core/usecases/tags/count-labels'
import { tagsController } from '@/src/adapters/api/tags-controller'
import { pgFoodRepository } from '@/src/infrastructure/postgres/pg-food-repository'
import { httpThumbnailFetcher } from '@/src/infrastructure/thumbnail/http-thumbnail-fetcher'
import { listFood } from '@/src/core/usecases/food/list-food'
import { addFood } from '@/src/core/usecases/food/add-food'
import { updateFood } from '@/src/core/usecases/food/update-food'
import { deleteFood } from '@/src/core/usecases/food/delete-food'
import { readFoodThumbnail } from '@/src/core/usecases/food/read-food-thumbnail'
import { foodController } from '@/src/adapters/api/food-controller'
// Type only: the Next routes import this module and must not load the MCP SDK
import type { McpDeps } from '@/src/adapters/mcp/create-mcp-server'

const feedSubscriptionRepository = pgFeedSubscriptionRepository(query)
const allowedFeedAddresses = parseAllowedAddresses(process.env.FEED_READER_ALLOWED_ADDRESSES)
if (allowedFeedAddresses.length > 0) {
    console.warn(
        `[code-gloss] SSRF allowlist active for the feeds and food routes: ${allowedFeedAddresses.join(', ')}. ` +
            'The MCP server keeps the public address rule'
    )
}
const routesFeedReader = httpFeedReader({ isAllowedAddress: allowingAddresses(allowedFeedAddresses) })
const thumbnailFetcher = httpThumbnailFetcher({ isAllowedAddress: allowingAddresses(allowedFeedAddresses) })
const mcpFeedReader = httpFeedReader()
export const gloseRepository = pgGloseRepository(query)
const personRepository = pgPersonRepository(query)
const quoteRepository = pgQuoteRepository(query)
const labelledItemReader = pgLabelledItemReader(query)
const foodRepository = pgFoodRepository(query)

export const container = {
    feedsController: feedsController({
        subscribeToFeed: subscribeToFeed({ feedSubscriptionRepository, clock: systemClock }),
        listFeedSubscriptions: listFeedSubscriptions({ feedSubscriptionRepository }),
        unsubscribeFromFeed: unsubscribeFromFeed({ feedSubscriptionRepository }),
        readFeed: readFeed({ feedSubscriptionRepository, feedReader: routesFeedReader })
    }),
    glosesController: glosesController({
        addGlose: addGlose({ gloseRepository, clock: systemClock }),
        listGloses: listGloses({ gloseRepository })
    }),
    peopleController: peopleController({
        listPeople: listPeople({ personRepository }),
        addPerson: addPerson({ personRepository, clock: systemClock }),
        deletePerson: deletePerson({ personRepository })
    }),
    quotesController: quotesController({
        listQuotes: listQuotes({ quoteRepository }),
        addQuote: addQuote({ quoteRepository, clock: systemClock }),
        deleteQuote: deleteQuote({ quoteRepository })
    }),
    tagsController: tagsController({
        countLabels: countLabels({ labelledItemReader })
    }),
    foodController: foodController({
        listFood: listFood({ foodRepository }),
        addFood: addFood({ foodRepository, thumbnailFetcher, clock: systemClock }),
        updateFood: updateFood({ foodRepository, thumbnailFetcher, clock: systemClock }),
        deleteFood: deleteFood({ foodRepository }),
        readFoodThumbnail: readFoodThumbnail({ foodRepository })
    })
}

export const createMcpDeps = (): McpDeps => ({
    searchGloses: searchGloses({ gloseRepository }),
    listFeedSubscriptions: listFeedSubscriptions({ feedSubscriptionRepository }),
    readFeed: readFeed({ feedSubscriptionRepository, feedReader: mcpFeedReader })
})
