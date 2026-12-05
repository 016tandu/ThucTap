# Multi-stage Dockerfile for Vite Client + Nginx
FROM node:24-alpine AS builder

WORKDIR /app
RUN npm install -g pnpm@10.22.0

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/client/package.json ./apps/client/

RUN pnpm install --frozen-lockfile

COPY packages/shared ./packages/shared
RUN pnpm --filter @bombarena/shared run build

COPY apps/client ./apps/client
RUN pnpm --filter @bombarena/client run build

# Nginx Static Server
FROM nginx:alpine AS runner
COPY apps/client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/apps/client/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
