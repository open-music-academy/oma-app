# The production image: the application is built inside, the final stage holds only what the server needs at
# runtime (compiled server, client build, static files, migrations, production dependencies).
#   docker build -t openmusicacademy/oma-app .

FROM node:26.15.0-alpine3.25 AS base
WORKDIR /app
# Node 25 and later no longer ship corepack; it installs pnpm in the version pinned in "packageManager"
RUN npm install --global corepack@0.37.0 && corepack enable pnpm
ENV PNPM_CONFIG_STORE_DIR=/pnpm-store
# bcrypt's install script compiles its native addon if it can't download the prebuilt one
RUN apk --no-cache add make g++ python3
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

FROM base AS build
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm install --frozen-lockfile
COPY . .
ENV NODE_ENV=production
# Client, CSS, translations and server into dist/, then .br and .gz files next to the client and static files
RUN pnpm build && pnpm compress

FROM base AS production-dependencies
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store pnpm install --frozen-lockfile --prod

FROM node:26.15.0-alpine3.25
ENV NODE_ENV=production
WORKDIR /app
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/migrations ./migrations
# The files the server reads from src/ at runtime (src/utils/app-paths.js)
COPY --from=build /app/src/static ./src/static
COPY --from=build /app/src/favicon/favicon-data.json ./src/favicon/
COPY --from=build /app/src/styles/global-variables.less ./src/styles/
COPY --from=build /app/dist ./dist
# Not root. Production uses port 80 inside the container; Docker lets every user open it
# (net.ipv4.ip_unprivileged_port_start is 0 in its containers).
USER node
# The flags are SERVER_NODE_ARGS in dev-tools/node-process.js
CMD ["node", "--no-experimental-global-navigator", "--enable-source-maps", "dist/server/index.js"]
