FROM node:24-alpine3.23 AS build
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY backend/ backend/
RUN npm run build -w backend && npm prune --omit=dev -w backend

FROM alpine:3.23
RUN apk add --no-cache libstdc++ ca-certificates && addgroup -g 1000 node && adduser -D -u 1000 -G node node
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/backend/package.json ./backend/package.json
COPY --from=build /app/backend/dist ./backend/dist
RUN apk upgrade --no-cache
USER node
EXPOSE 4000
CMD ["node", "backend/dist/server.js"]
