# syntax=docker/dockerfile:1

FROM node:24.21.0-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx next build

FROM node:24.21.0-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/infra/database/connectionPool.ts ./infra/database/
COPY --from=build --chown=node:node /app/infra/database/scripts/migrate.ts /app/infra/database/scripts/migrations.sql ./infra/database/scripts/
USER node
EXPOSE 3000
CMD ["node", "server.js"]
