# Documentación de Configuración - Nómina AgentesIA Cloud

## Resumen de la Arquitectura

```
Internet
    ↓ HTTPS (443)
Traefik (Reverse Proxy)
    ↓ HTTP (internal)
Frontend (Next.js:3000) ↔ Backend (Node.js:8080)
                                ↓
                        PostgreSQL (5432)
```

## Configuración Actual

### 1. Dominio y HTTPS
- **Dominio**: `nomina.agentesia.cloud`
- **HTTPS**: Configurado mediante Traefik con certificados SSL automáticos
- **Acceso público**:
  - Frontend: `https://nomina.agentesia.cloud`
  - API: `https://nomina.agentesia.cloud/api/*`

### 2. Traefik Configuration (`/etc/dokploy/traefik/dynamic/nomina.yml`)

```yaml
http:
  routers:
    # Backend
    nomina-backend:
      rule: "Host(`nomina.agentesia.cloud`) && PathPrefix(`/api`)"
      service: "nomina-backend"
      entryPoints: "websecure"
      tls:
        certResolver: "letsencrypt"

    # Frontend
    nomina-frontend:
      rule: "Host(`nomina.agentesia.cloud`)"
      service: "nomina-frontend"
      entryPoints: "websecure"
      tls:
        certResolver: "letsencrypt"

  services:
    # Backend Service
    nomina-backend:
      loadBalancer:
        servers:
          - url: "http://10.0.1.208:8080"  # IP del backend en Dokploy

    # Frontend Service
    nomina-frontend:
      loadBalancer:
        servers:
          - url: "http://nomina-frontend:3000"  # Nombre del contenedor Docker
```

### 3. Backend Configuration

#### Environment Variables
```bash
NODE_ENV=production
PORT=8080
DATABASE_URL="postgresql://nomina_user:nomina_secure_2024@localhost:5432/nomina_db?schema=public"
JWT_SECRET="nomina-agentesia-cloud-production-jwt-secret-key-2025"
```

#### API Endpoints Disponibles
- `POST /api/auth/login` - Autenticación
- `POST /api/auth/seed` - Crear usuarios de demo
- `GET /api/auth/profile` - Obtener perfil de usuario
- `GET /api/auth/verify` - Verificar token
- `POST /api/auth/logout` - Cerrar sesión
- `GET /api/empleados/stats` - Estadísticas de empleados
- `GET /api/nominas/stats` - Estadísticas de nóminas
- `GET /api/empleados` - Listar todos los empleados
- `POST /api/empleados` - Crear nuevo empleado
- `GET /api/nomina/liquidaciones` - Listar liquidaciones
- `GET /health` - Health check

#### Docker Deployment
```bash
# Backend está desplegado en Dokploy
docker run -d \
  --name nomina-backend \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgresql://nomina_user:nomina_secure_2024@localhost:5432/nomina_db?schema=public" \
  -e JWT_SECRET="nomina-agentesia-cloud-production-jwt-secret-key-2025" \
  -p 8080:8080 \
  nominaagentesiacloud-backend:latest
```

### 4. Frontend Configuration

#### Next.js Configuration (`next.config.ts`)
```typescript
const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-slot', 'class-variance-authority']
  },
  images: {
    domains: ['nomina.agentesia.cloud']
  },
  // Los rewrites ya no son necesarios ya que Traefik maneja el routing
};
```

#### Environment Variables
```bash
NEXTAUTH_URL=https://nomina.agentesia.cloud
NEXT_PUBLIC_APP_URL=https://nomina.agentesia.cloud
```

#### Docker Deployment
```bash
# Frontend desplegado en Dokploy
docker run -d \
  --name nomina-frontend \
  --network nomina-network \
  -p 3000:3000 \
  nominaagentesiacloud-frontend:latest
```

### 5. Usuarios de Demo

| Email | Password | Rol |
|-------|----------|-----|
| admin@nomina.com | admin123 | ADMIN |
| liquidar@nomina.com | liquidar123 | CONTADOR |
| formulador@nomina.com | formulador123 | RH |

### 6. Verificación del Sistema

#### Verificar Backend
```bash
curl -X GET https://nomina.agentesia.cloud/health
# Debería retornar: {"status":"ok","timestamp":"...","uptime":...}

curl -X POST https://nomina.agentesia.cloud/api/auth/seed \
  -H "Content-Type: application/json"
# Debería retornar: {"success":true,"message":"Usuarios de demo creados"}
```

#### Verificar Frontend
```bash
curl -I https://nomina.agentesia.cloud
# Debería retornar 200 OK

curl -I https://nomina.agentesia.cloud/login
# Debería retornar 200 OK
```

### 7. Problemas Comunes y Soluciones

#### Problema: Frontend muestra 404
- **Causa**: Traefik no está enrutanado correctamente al frontend
- **Solución**: Verificar que el contenedor frontend está corriendo y accesible
- **Comando**: `docker logs nomina-frontend`

#### Problema: API retorna 502 Bad Gateway
- **Causa**: Backend no está accesible desde Traefik
- **Solución**: Verificar IP del backend en Dokploy (10.0.1.208:8080)
- **Comando**: `docker logs nomina-backend`

#### Problema: Base de datos no conecta
- **Causa**: PostgreSQL no está corriendo o credenciales incorrectas
- **Solución**: Verificar servicio de PostgreSQL
- **Comando**: `docker exec -it postgres psql -U nomina_user -d nomina_db`

### 8. Diagrama de Flujo de Autenticación

```
1. Usuario visita https://nomina.agentesia.cloud/login
2. Frontend muestra formulario de login
3. Usuario ingresa credenciales
4. Frontend POST a https://nomina.agentesia.cloud/api/auth/login
5. Backend verifica credenciales y retorna JWT
6. Frontend almacena token y redirige al dashboard
7. Dashboard carga datos desde /api/empleados/stats y /api/nominas/stats
```

### 9. Logs Útiles

```bash
# Ver logs de Traefik
docker logs -f traefik

# Ver logs de backend
docker logs -f nomina-backend

# Ver logs de frontend
docker logs -f nomina-frontend

# Ver logs de PostgreSQL
docker logs -f postgres
```

### 10. Comandos de Mantenimiento

```bash
# Reiniciar servicios
docker restart nomina-backend nomina-frontend traefik

# Actualizar imágenes
docker pull nominaagentesiacloud-backend:latest
docker pull nominaagentesiacloud-frontend:latest

# Limpiar recursos no utilizados
docker system prune -f
```

## Estado Actual (Última Verificación)

- ✅ Backend API funcionando en HTTPS
- ✅ Endpoints de autenticación respondiendo correctamente
- ✅ Base de datos conectada
- ✅ Frontend desplegado y funcionando
- ✅ Login página accesible
- ⏳ Configurar HTTPS para frontend (Traefik teniendo problemas)

## Acceso Directo Mientras se Soluciona HTTPS

### Frontend (HTTP)
- URL: http://nomina.agentesia.cloud:3002
- Login: http://nomina.agentesia.cloud:3002/login

### Backend API (HTTPS)
- Base URL: https://nomina.agentesia.cloud/api
- Health: https://nomina.agentesia.cloud/health

### Para Habilitar HTTPS en Frontend
Ejecutar: `/var/www/nomina.agentesia.cloud/proxy.sh` (requiere sudo)