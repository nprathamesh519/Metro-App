FROM node:24-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY tsconfig.server.json ./
COPY shared ./shared
COPY server ./server
COPY client ./client
COPY data ./data
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=8080
ENV TRUST_PROXY=true

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY --from=build /app/data ./data

RUN chown -R node:node /app
USER node

EXPOSE 8080
CMD ["node", "dist/server/server/src/index.js"]
