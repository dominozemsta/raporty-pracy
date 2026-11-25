FROM node:22-bookworm-slim AS frontend-builder

WORKDIR /app/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN mkdir -p /data/uploads /data/backups && chown -R node:node /data

COPY package*.json ./

RUN npm install --omit=dev

COPY src/ ./src/
COPY db/ ./db/
COPY --from=frontend-builder /app/dist ./dist

RUN chown -R node:node /app

USER node

EXPOSE 3000

CMD ["node", "src/server.js"]