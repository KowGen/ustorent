FROM node:22-alpine AS base
RUN corepack enable

WORKDIR /app
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/web ./apps/web

RUN pnpm install --no-frozen-lockfile
RUN pnpm generate:api
RUN pnpm --filter @ustorent/web build

EXPOSE 3000
CMD ["pnpm", "--filter", "@ustorent/web", "start"]
