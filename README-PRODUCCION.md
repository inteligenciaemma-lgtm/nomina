# Sistema Nómina Colombia AI - Guía de Producción

## 🚀 Configuración con Traefik y Docker

### Requisitos Previos
- Docker y Docker Compose instalados
- Dominio `nomina.agentesia.cloud` apuntando al servidor
- Acceso root/sudo al servidor

### Configuración del Entorno

1. **Variables de Entorno**
   ```bash
   # Copiar archivo de entorno
   cp .env.example .env

   # Editar con valores reales de producción
   nano .env
   ```

2. **Configuración SSL con Let's Encrypt**
   El sistema configura automáticamente certificados SSL usando Traefik y Let's Encrypt.

### Inicio del Sistema

1. **Construir e iniciar todos los servicios**
   ```bash
   docker-compose up -d --build
   ```

2. **Verificar estado de los servicios**
   ```bash
   docker-compose ps
   docker-compose logs
   ```

3. **Monitorear salud de los servicios**
   ```bash
   # Backend API
   curl https://nomina.agentesia.cloud/api/health

   # Frontend
   curl https://nomina.agentesia.cloud/

   # Traefik Dashboard
   curl http://localhost:8080/dashboard/
   ```

### Arquitectura del Sistema

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API   │    │   PostgreSQL    │
│   Next.js       │◄───►│   Express.js    │◄───►│   Database      │
│   Port: 3000    │    │   Port: 8080    │    │   Port: 5432    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         │              ┌─────────────────┐             │
         │              │      Redis      │             │
         │              │   Port: 6379    │             │
         │              └─────────────────┘             │
         │                                              │
         └──────────────────────┬───────────────────────┘
                                │
                    ┌─────────────────┐
                    │    Traefik      │
                    │   Reverse Proxy │
                    │   SSL/HTTPS     │
                    │   Ports: 80/443 │
                    └─────────────────┘
```

### Acceso a la Aplicación

- **Frontend**: https://nomina.agentesia.cloud
- **API Backend**: https://nomina.agentesia.cloud/api
- **Traefik Dashboard**: http://servidor:8080/dashboard/

### Usuarios Iniciales

| Rol | Email | Contraseña | Permisos |
|-----|-------|------------|----------|
| ADMIN | admin@nomina.com | admin123 | Acceso completo |
| CONTADOR | contador@nomina.com | contador123 | Nómina y reportes |
| RH | rh@nomina.com | rh123 | Empleados y nómina básica |
| EMPLEADO | empleado@nomina.com | empleado123 | Solo sus datos |

### Mantenimiento

1. **Actualizar la aplicación**
   ```bash
   docker-compose down
   docker-compose pull
   docker-compose up -d --build
   ```

2. **Backups de la base de datos**
   ```bash
   # Crear backup
   docker-compose exec postgres pg_dump -U nomina_user nomina_colombia > backup_$(date +%Y%m%d).sql

   # Restaurar backup
   docker-compose exec -i postgres psql -U nomina_user nomina_colombia < backup_YYYYMMDD.sql
   ```

3. **Logs y Monitoreo**
   ```bash
   # Ver logs en tiempo real
   docker-compose logs -f backend
   docker-compose logs -f frontend

   # Ver logs específicos
   docker-compose logs --tail=100 backend
   ```

### Configuración de Seguridad

- **JWT Secret**: Cambiar en producción
- **Base de Datos**: Usar contraseñas fuertes
- **Redis**: Habilitar autenticación
- **SSL**: Certificados automáticos via Let's Encrypt
- **CORS**: Configurado para dominios específicos
- **Rate Limiting**: Protección contra ataques DDoS

### Escalabilidad

El sistema está diseñado para escalar horizontalmente:
- **Backend**: Múltiples instancias con load balancing
- **Frontend**: Múltiples instancias con cache
- **Base de Datos**: Posibilidad de replicación
- **Redis**: Cluster para alta disponibilidad

### Troubleshooting

1. **Problemas con SSL**
   ```bash
   # Verificar certificados
   docker-compose logs traefik | grep acme

   # Reiniciar Traefik
   docker-compose restart traefik
   ```

2. **Conexión a la base de datos**
   ```bash
   # Verificar conexión
   docker-compose exec postgres psql -U nomina_user -d nomina_colombia -c "SELECT 1;"
   ```

3. **Memoria o CPU alta**
   ```bash
   # Monitorear recursos
   docker stats

   # Reiniciar servicio específico
   docker-compose restart backend
   ```

### Variables de Entorno Importantes

| Variable | Descripción | Valor por Defecto |
|----------|-------------|-------------------|
| `DB_PASSWORD` | Contraseña de PostgreSQL | nomina_secure_2024 |
| `REDIS_PASSWORD` | Contraseña de Redis | redis_secure_2024 |
| `JWT_SECRET` | Secret para JWT tokens | Generado automáticamente |
| `DOMAIN` | Dominio de la aplicación | nomina.agentesia.cloud |
| `NODE_ENV` | Entorno de ejecución | production |

### Soporte

Para issues o soporte técnico:
1. Verificar logs de los servicios
2. Revisar documentación en `/docs`
3. Contactar al equipo de desarrollo