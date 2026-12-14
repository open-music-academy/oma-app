FROM node:26.15.0-alpine3.25

ENV NODE_ENV="production"

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml /app/

# Node 25 and later no longer ship corepack; it installs pnpm in the version pinned in "packageManager".
# make, g++ and python3 build bcrypt's native addon if no prebuilt binary fits.
RUN apk --no-cache add curl git make gcc g++ python3 \
    && npm install --global corepack@0.37.0 \
    && corepack enable pnpm \
    && pnpm install --frozen-lockfile --prod

COPY . /app/

# --no-experimental-global-navigator: see dev-tools/node-process.js
CMD ["node", "--no-experimental-global-navigator", "--experimental-json-modules", "--experimental-loader", "@educandu/node-jsx-loader", "--enable-source-maps", "src/index.js"]
