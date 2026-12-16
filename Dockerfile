# --- build del cliente ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY shared shared
COPY server/src server/src
COPY server/tsconfig.json server/
COPY client client
RUN npm run build -w client

# --- runtime: servidor + cliente estático en un solo proceso ---
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3001 STATIC_DIR=/app/client/dist
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev -w server
COPY shared shared
COPY server/src server/src
COPY server/tsconfig.json server/
COPY --from=build /app/client/dist client/dist
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3001/health || exit 1
CMD ["node_modules/.bin/tsx", "server/src/index.ts"]
