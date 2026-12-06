# Servidor completo DEEP SPACE 3D (estáticos + WebSocket dedicado) para Render / Railway / Fly.io / VPS
# Etapa 1: build del bundle WebGL con devDependencies (esbuild)
FROM node:20-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY build.mjs ./
COPY src ./src
COPY public ./public
RUN node build.mjs

# Etapa 2: runtime mínimo solo con dependencias de producción (ws)
FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server ./server
COPY src ./src
COPY --from=build /app/public ./public
# Render inyecta PORT=10000 en runtime; no fijamos ENV PORT aquí para respetarlo siempre.
EXPOSE 10000
CMD ["node", "server/index.mjs"]
