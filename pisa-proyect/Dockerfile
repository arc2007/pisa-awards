# syntax=docker/dockerfile:1
# Contexto de build: la raíz del repo (por eso las rutas empiezan por pisa-proyect/).

# ---- Frontend (Angular) ----
FROM node:20-alpine AS build_front
WORKDIR /app
COPY pisa-proyect/package*.json ./
RUN npm ci
COPY pisa-proyect/ ./
RUN npm run build

# ---- Backend (Express + SQLite) ----
FROM node:20-alpine AS build_back
WORKDIR /app/backend
# Herramientas para compilar sqlite3 (módulo nativo)
RUN apk add --no-cache python3 make g++
COPY pisa-proyect/backend/package*.json ./
RUN npm ci
COPY pisa-proyect/backend/*.ts pisa-proyect/backend/tsconfig.json ./
COPY pisa-proyect/backend/routes ./routes
COPY pisa-proyect/backend/middleware ./middleware
COPY pisa-proyect/backend/seed-data ./seed-data
RUN npm run build && npm prune --omit=dev

# ---- Runtime ----
FROM node:20-alpine
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
WORKDIR /app/backend
COPY --from=build_back /app/backend/package*.json ./
COPY --from=build_back /app/backend/node_modules ./node_modules
COPY --from=build_back /app/backend/dist ./dist
# server.js sirve el frontend desde dist/public
COPY --from=build_front /app/dist/pisa-proyect/browser ./dist/public
# La BD vive en el volumen de Fly (SQLITE_DIR=/data, ver fly.toml)
CMD ["node", "dist/server.js"]
