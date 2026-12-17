FROM node:24-alpine3.23 AS build
WORKDIR /app
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY frontend/ frontend/
RUN npm run build -w frontend && npm prune --omit=dev -w frontend

FROM alpine:3.23
RUN apk add --no-cache libstdc++ ca-certificates && addgroup -g 1000 node && adduser -D -u 1000 -G node node
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/frontend/package.json ./frontend/package.json
COPY --from=build --chown=node:node /app/frontend/.next ./frontend/.next
RUN apk upgrade --no-cache
USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "frontend", "-H", "0.0.0.0"]
