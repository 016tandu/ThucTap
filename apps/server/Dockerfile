# Multi-stage Dockerfile for NestJS Real-time Server
FROM node:24-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm@10.22.0

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/server/package.json ./apps/server/

RUN pnpm install --frozen-lockfile

COPY packages/shared ./packages/shared
RUN pnpm --filter @bombarena/shared run build

COPY apps/server ./apps/server
RUN pnpm --filter @bombarena/server run build

# Production Runner
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=builder /app ./

EXPOSE 4000
CMD ["node", "apps/server/dist/main.js"]
