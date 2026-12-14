FROM node:20.17.0-alpine3.20

ENV NODE_ENV="production"

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml /app/

# The corepack bundled with Node 20.17 cannot verify current pnpm releases (npm's signing keys
# changed), so a newer corepack installs pnpm in the version pinned in "packageManager"
RUN apk --no-cache add curl git make gcc g++ python3 pkgconfig pixman-dev cairo-dev pango-dev libjpeg-turbo-dev giflib-dev \
    && npm install --global corepack@0.37.0 \
    && corepack enable pnpm \
    && pnpm install --frozen-lockfile --prod

COPY . /app/

CMD ["node", "--experimental-json-modules", "--experimental-loader", "@educandu/node-jsx-loader", "--enable-source-maps", "src/index.js"]
