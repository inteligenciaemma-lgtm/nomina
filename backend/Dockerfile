# Dockerfile para Backend - Sistema Nómina Colombia AI
FROM node:18-alpine as base

WORKDIR /app

# Instalar dependencias del sistema
RUN apk add --no-cache libc6-compat

# Copiar archivos de dependencias
COPY package*.json ./
COPY tsconfig.json ./

# Instalar dependencias
RUN npm install --omit=dev && npm cache clean --force

# Etapa de desarrollo
FROM base as dev
RUN npm install
COPY . .
EXPOSE 8080
CMD ["npm", "run", "dev"]

# Etapa de build
FROM base as build
RUN npm install
COPY . .
RUN npm run build

# Etapa de producción - versión simplificada
FROM node:18-alpine as production
WORKDIR /app

# Instalar dependencias del sistema
RUN apk add --no-cache libc6-compat openssl

# Copiar archivos de dependencias
COPY package*.json ./
COPY tsconfig.json ./

# Instalar todas las dependencias (incluyendo dev para build)
RUN npm install

# Copiar código fuente
COPY . .

# Generar Prisma client
RUN npx prisma generate

# Compilar TypeScript
RUN npm run build

# Eliminar dependencias de desarrollo
RUN npm prune --omit=dev

# Crear usuario no root para seguridad
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nomina

# Cambiar propietario de los archivos
RUN chown -R nomina:nodejs /app

# Configurar usuario
USER nomina

EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=5 \
  CMD node -e "require('http').get('http://localhost:8080/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1))"

CMD ["node", "dist/server.js"]
