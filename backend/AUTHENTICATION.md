# Sistema de Autenticación - Nómina Colombia AI

## Overview

Este documento describe el sistema de autenticación completo implementado para el sistema de nómina colombiano, incluyendo JWT, RBAC, refresh tokens y seguridad avanzada.

## Características Principales

### 🔐 Autenticación
- **JWT Tokens**: Access tokens con expiración configurable
- **Refresh Tokens**: Tokens de larga duración para renovar sesión
- **Hashing con bcrypt**: Contraseñas seguras con salt rounds configurables
- **Bloqueo de cuentas**: Protección contra ataques de fuerza bruta
- **Rate Limiting**: Limitación de intentos de login

### 👥 Roles y Permisos (RBAC)
- **ADMIN**: Acceso completo al sistema
- **CONTADOR**: Gestión de nómina y reportes
- **RH**: Gestión de empleados y nómina básica
- **EMPLEADO**: Acceso solo a sus propios datos

### 🔒 Seguridad Avanzada
- **Validación de tokens**: Verificación de estado de usuario activo
- **Auditoría**: Logging de acciones de autenticación
- **CORS**: Configuración segura de orígenes permitidos
- **Headers de seguridad**: Helmet, CSP, HSTS

## Configuración

### Variables de Entorno

```bash
# JWT Configuration
JWT_SECRET="your-secret-key-change-in-production"
JWT_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="7d"

# Security Configuration
BCRYPT_ROUNDS=12
MAX_LOGIN_ATTEMPTS=5
BLOCK_DURATION_MINUTES=30
```

### Estructura de Archivos

```
src/
├── controllers/
│   └── AuthController.ts          # Controlador de autenticación
├── middleware/
│   └── auth.ts                    # Middleware de autenticación
├── models/
│   └── Usuario.ts                 # Modelo de usuario con Prisma
├── routes/
│   └── auth.ts                    # Rutas de autenticación
└── types/
    └── auth.types.ts              # Tipos de TypeScript
```

## API Endpoints

### 📡 Rutas Públicas

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@nomina.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "admin@nomina.com",
      "nombre": "Administrador del Sistema",
      "role": "ADMIN",
      "activo": true,
      "ultimoAcceso": "2024-01-01T00:00:00.000Z",
      "created_at": "2024-01-01T00:00:00.000Z",
      "updated_at": "2024-01-01T00:00:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900000
  }
}
```

#### Registro
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "nuevo@nomina.com",
  "password": "password123",
  "nombre": "Usuario Nuevo",
  "role": "EMPLEADO"
}
```

#### Refresh Token
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### 🔒 Rutas Protegidas

Todas las rutas protegidas requieren el header:
```http
Authorization: Bearer <access-token>
```

#### Perfil de Usuario
```http
GET /api/auth/profile
```

#### Cambiar Contraseña
```http
PUT /api/auth/change-password
Content-Type: application/json

{
  "currentPassword": "password123",
  "newPassword": "nuevaPassword123"
}
```

#### Logout
```http
POST /api/auth/logout
```

## Middleware de Autenticación

### validateToken
Middleware básico para verificar JWT tokens:
```typescript
import { validateToken } from '../middleware/auth';

router.get('/protected', validateToken, controller.method);
```

### requireRole
Restringe acceso por roles específicos:
```typescript
import { requireRole } from '../middleware/auth';
import { UserRole } from '../types/auth.types';

router.get('/admin-only',
  validateToken,
  requireRole([UserRole.ADMIN]),
  controller.method
);
```

### requirePermission
Control de acceso basado en permisos granulares:
```typescript
import { requirePermission } from '../middleware/auth';

router.post('/employees',
  validateToken,
  requirePermission('empleados:write'),
  controller.createEmployee
);
```

### Middleware Combinados
```typescript
// Solo admins y contadores pueden acceder
router.get('/nomina',
  validateToken,
  requireRole([UserRole.ADMIN, UserRole.CONTADOR]),
  controller.getNomina
);
```

## Permisos por Rol

### ADMIN
- `users:read,write,delete`
- `empleados:read,write,delete`
- `nomina:read,write,delete`
- `config:read,write`
- `reports:read,write`
- `system:admin`

### CONTADOR
- `empleados:read`
- `nomina:read,write`
- `reports:read,write`

### RH
- `empleados:read,write`
- `nomina:read`
- `reports:read`

### EMPLEADO
- `empleados:read:own`
- `nomina:read:own`
- `reports:read:own`

## Ejemplos de Uso

### Login y Acceso a Rutas Protegidas

```typescript
// 1. Login
const loginResponse = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@nomina.com',
    password: 'admin123'
  })
});

const { accessToken, refreshToken } = loginResponse.data;

// 2. Almacenar tokens
localStorage.setItem('accessToken', accessToken);
localStorage.setItem('refreshToken', refreshToken);

// 3. Acceder a rutas protegidas
const protectedData = await fetch('/api/empleados', {
  headers: {
    'Authorization': `Bearer ${accessToken}`
  }
});
```

### Manejo de Refresh Token

```typescript
// Interceptor para renovar tokens automáticamente
async function fetchWithAuth(url, options = {}) {
  let response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
    }
  });

  if (response.status === 401) {
    // Token expirado, intentar refresh
    const refreshResponse = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        refreshToken: localStorage.getItem('refreshToken')
      })
    });

    if (refreshResponse.ok) {
      const { accessToken: newAccessToken, refreshToken: newRefreshToken } = refreshResponse.data;
      localStorage.setItem('accessToken', newAccessToken);
      localStorage.setItem('refreshToken', newRefreshToken);

      // Reintentar la petición original
      response = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          'Authorization': `Bearer ${newAccessToken}`
        }
      });
    }
  }

  return response;
}
```

## Seguridad

### Best Practices Implementadas

1. **Contraseñas**: Hashing con bcrypt (12 rounds)
2. **Tokens**: JWT con expiración corta (15 min)
3. **Refresh Tokens**: Almacenados en base de datos con expiración
4. **Rate Limiting**: Prevención de ataques de fuerza bruta
5. **Bloqueo de Cuentas**: 5 intentos fallidos bloquean por 30 minutos
6. **CORS**: Orígenes restringidos
7. **Headers**: Helmet con CSP y HSTS
8. **Auditoría**: Logging de acciones importantes

### Consideraciones de Producción

1. **JWT Secret**: Cambiar el valor por defecto
2. **HTTPS**: Siempre usar en producción
3. **Environment Variables**: Nunca exponer secrets
4. **Password Policy**: Implementar requisitos de contraseña
5. **Session Management**: Implementar logout en todos los dispositivos
6. **Token Storage**: Considerar HttpOnly cookies para mejor seguridad

## Usuarios Iniciales

El sistema incluye usuarios de prueba creados durante el seed:

| Email | Rol | Contraseña | Permisos |
|-------|-----|------------|-----------|
| admin@nomina.com | ADMIN | admin123 | Acceso completo |
| contador@nomina.com | CONTADOR | contador123 | Nómina y reportes |
| rh@nomina.com | RH | rh123 | Empleados y nómina básica |
| empleado@nomina.com | EMPLEADO | empleado123 | Solo sus datos |

**⚠️ Importante**: Cambiar estas contraseñas en producción!

## Errores Comunes

### 401 Unauthorized
- Token inválido o expirado
- Usuario inactivo o bloqueado
- Credenciales incorrectas

### 403 Forbidden
- Permisos insuficientes para el recurso
- Rol no autorizado para la operación

### 429 Too Many Requests
- Demasiados intentos de login
- Rate limit excedido

## Testing

### Ejecutar Tests
```bash
npm test
npm run test:coverage
```

### Endpoints de Health Check
```http
GET /health                    # Health check básico
GET /api/auth/health           # Health check de autenticación
GET /api/auth/verify          # Verificar token actual
```

## Integración con Sistema Existente

El sistema de autenticación está diseñado para integrarse fácilmente con las rutas existentes:

```typescript
// Proteger rutas existentes
app.get('/api/empleados',
  validateToken,
  requireRole([UserRole.ADMIN, UserRole.CONTADOR, UserRole.RH]),
  empleadosController.obtenerEmpleados
);
```

El sistema está completamente integrado y listo para usar en producción con las configuraciones de seguridad adecuadas.