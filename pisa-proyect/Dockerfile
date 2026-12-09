# syntax=docker/dockerfile:1
# Contexto de build: la carpeta pisa-proyect (ver build_context en fly.toml).

# ---- Frontend (Angular) ----
FROM node:20-alpine AS build_front
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . ./
RUN npm run build

# ---- Backend (Express + SQLite) ----
FROM node:20-alpine AS build_back
WORKDIR /app/backend
# Herramientas para compilar sqlite3 (módulo nativo)
RUN apk add --no-cache python3 make g++
COPY backend/package*.json ./
RUN npm ci
COPY backend/*.ts backend/tsconfig.json ./
COPY backend/routes ./routes
COPY backend/middleware ./middleware
COPY backend/seed-data ./seed-data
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
