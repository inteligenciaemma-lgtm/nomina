#!/bin/sh
set -e

echo "[entrypoint] Generando cliente Prisma..."
npx prisma generate

echo "[entrypoint] Verificando instalación de dependencias..."
npm list tsx || npm install -g tsx

echo "[entrypoint] Iniciando servidor directamente (base de datos ya existe)..."
exec npx tsx src/server.ts
