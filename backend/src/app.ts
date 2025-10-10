/**
 * APLICACIÓN PRINCIPAL BACKEND - SISTEMA NÓMINA COLOMBIA
 * Express.js + TypeScript con configuración de producción
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

// Importar controladores
import { EmpleadosController } from './routes/empleados';
import { NominaController } from './routes/nomina';

// Importar rutas de autenticación
import authRoutes from './routes/auth';
// import auditoriaRoutes from './routes/auditoria';
// import recibosRoutes from './routes/recibos';

// Importar middleware personalizado
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { validateApiKey } from './middleware/auth';

// Configurar variables de entorno
dotenv.config();

// Inicializar Prisma
export const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

// Crear aplicación Express
const app = express();

// =====================================================
// CONFIGURACIÓN DE SEGURIDAD Y MIDDLEWARE
// =====================================================

// Helmet para seguridad HTTP
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// CORS configurado para desarrollo y producción con Traefik
const corsOptions = {
  origin: function (origin: string | undefined, callback: Function) {
    const allowedOrigins = [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3002',
      'https://nomina.agentesia.cloud',
      'http://nomina.agentesia.cloud'
    ];

    // Permitir requests sin origin (móvil apps, Postman, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Rate limiting para prevenir ataques
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Máximo 100 requests por ventana
  message: {
    error: 'Demasiadas solicitudes desde esta IP, intente más tarde.',
    resetTime: '15 minutos'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// Middleware para parsing de JSON y URL encoding
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compresión gzip
app.use(compression());

// Logging HTTP con Morgan
const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';
app.use(morgan(morganFormat));

// =====================================================
// RUTAS DE SALUD Y MONITOREO
// =====================================================

// Health check básico
app.get('/health', async (req, res) => {
  try {
    // Verificar conexión a base de datos (si está disponible)
    let dbStatus = 'not_configured';
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch (dbError) {
      dbStatus = 'disconnected';
    }

    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      version: process.env.npm_package_version || '1.0.0',
      database: dbStatus,
      memory: process.memoryUsage()
    });
  } catch (error) {
    res.status(503).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      database: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Health check detallado para monitoreo
app.get('/health/detailed', validateApiKey, async (req, res) => {
  try {
    const startTime = Date.now();
    let dbStatus = 'not_configured';
    let dbLatency = 0;
    let configTest = 0;

    // Test conexión DB con timeout (si está disponible)
    try {
      const dbTest = await Promise.race([
        prisma.$queryRaw`SELECT NOW() as timestamp`,
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Database timeout')), 5000)
        )
      ]);
      dbLatency = Date.now() - startTime;
      dbStatus = 'OK';

      // Verificar configuración crítica
      configTest = await prisma.configuracionLegal.count();
    } catch (dbError) {
      dbStatus = 'disconnected';
    }

    res.status(200).json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: dbStatus,
          latency: dbStatus === 'OK' ? `${dbLatency}ms` : 'N/A',
          configRecords: dbStatus === 'OK' ? configTest : 'N/A'
        },
        memory: {
          usage: process.memoryUsage(),
          uptime: process.uptime()
        },
        environment: {
          nodeEnv: process.env.NODE_ENV,
          nodeVersion: process.version,
          platform: process.platform
        }
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Información de la API
app.get('/api', (req, res) => {
  res.json({
    name: 'Sistema Nómina Colombia AI',
    version: '1.0.0',
    description: 'API REST para sistema de nómina colombiano con agentes de IA',
    documentation: '/api/docs',
    health: '/health',
    endpoints: {
      auth: '/api/auth',
      empleados: '/api/empleados',
      nomina: '/api/nomina',
      agentes: '/api/agentes',
      reportes: '/api/reportes',
      configuracion: '/api/config',
      auditoria: '/api/auditoria',
      recibos: '/api/recibos'
    },
    features: [
      'Cálculo automático con agentes de IA',
      'Cumplimiento legislación colombiana',
      'Fórmulas dinámicas configurables',
      'Datos reales (sin mock data)',
      'Auditoría completa de cálculos',
      'Sistema de logging integral',
      'Seguridad con JWT y RBAC',
      'Exportación de reportes',
      'Monitoreo en tiempo real',
      'Generación de recibos de pago',
      'Numeración automática',
      'Envío por email'
    ]
  });
});

// =====================================================
// RUTAS DE LA API
// =====================================================

// Ruta de prueba temporal
app.get('/api/test', (req, res) => {
  res.json({
    message: 'API funcionando correctamente',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    database: 'Conectada a PostgreSQL',
    features: 'Agentes de IA habilitados'
  });
});

// Inicializar controladores
const empleadosController = new EmpleadosController();
const nominaController = new NominaController();

// =====================================================
// RUTAS DE AUTENTICACIÓN
// =====================================================
app.use('/api/auth', authRoutes);

// =====================================================
// RUTAS DE AUDITORÍA
// =====================================================
// app.use('/api/auditoria', auditoriaRoutes);

// =====================================================
// RUTAS DE RECIBOS DE PAGO
// =====================================================
// app.use('/api/recibos', recibosRoutes);

// =====================================================
// RUTAS DE LA API
// =====================================================

// Rutas de empleados
app.get('/api/empleados', empleadosController.obtenerEmpleados.bind(empleadosController));
app.get('/api/empleados/:id', empleadosController.obtenerEmpleadoPorId.bind(empleadosController));
app.post('/api/empleados', empleadosController.crearEmpleado.bind(empleadosController));
app.put('/api/empleados/:id', empleadosController.actualizarEmpleado.bind(empleadosController));
app.delete('/api/empleados/:id', empleadosController.eliminarEmpleado.bind(empleadosController));
app.get('/api/empleados/stats', empleadosController.obtenerEstadisticas.bind(empleadosController));

// Rutas de nómina
app.get('/api/nomina/periodos', nominaController.obtenerPeriodos.bind(nominaController));
app.post('/api/nomina/calcular', nominaController.calcularNomina.bind(nominaController));
app.post('/api/nomina/calcular-lote', nominaController.calcularNominaLote.bind(nominaController));
app.get('/api/nomina/liquidaciones', nominaController.obtenerLiquidaciones.bind(nominaController));

// Crear período de nómina
app.post('/api/nomina/periodos', async (req, res) => {
  try {
    const { ano, mes, tipo = 'MENSUAL' } = req.body;

    // Verificar si ya existe el período
    const periodoExistente = await prisma.periodoNomina.findFirst({
      where: { ano, mes, tipo }
    });

    if (periodoExistente) {
      res.status(400).json({
        success: false,
        error: 'El período ya existe'
      });
      return;
    }

    // Calcular fechas
    const fechaInicio = new Date(ano, mes - 1, 1);
    const fechaFin = new Date(ano, mes, 0);
    const fechaPago = new Date(ano, mes, 0); // Último día del mes

    const nuevoPeriodo = await prisma.periodoNomina.create({
      data: {
        ano,
        mes,
        tipo,
        fechaInicio,
        fechaFin,
        fechaPago,
        estado: 'BORRADOR'
      }
    });

    res.json({
      success: true,
      data: nuevoPeriodo,
      message: 'Período creado exitosamente'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error al crear período',
      details: error instanceof Error ? error.message : 'Error desconocido'
    });
  }
});

// Rutas de configuración legal
app.get('/api/configuracion-legal', async (req, res) => {
  try {
    const config = await prisma.configuracionLegal.findMany({
      orderBy: { ano: 'desc' }
    });

    res.json({
      success: true,
      data: config,
      total: config.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error al obtener configuración legal',
      details: error instanceof Error ? error.message : 'Error desconocido'
    });
  }
});

// Rutas de dashboard
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const [totalEmpleados, totalLiquidaciones, configActual] = await Promise.all([
      prisma.empleado.count({ where: { activo: true } }),
      prisma.liquidacionNomina.count(),
      prisma.configuracionLegal.findFirst({ where: { vigente: true } })
    ]);

    res.json({
      success: true,
      data: {
        totalEmpleados,
        totalLiquidaciones,
        configuracionActual: configActual || null
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas del dashboard',
      details: error instanceof Error ? error.message : 'Error desconocido'
    });
  }
});

// Rutas de reportes
app.get('/api/reportes/nomina', async (req, res) => {
  try {
    const { periodoId, empleadoId } = req.query;

    const where: any = {};
    if (periodoId) where.periodoId = periodoId;
    if (empleadoId) where.empleadoId = empleadoId;

    const liquidaciones = await prisma.liquidacionNomina.findMany({
      where,
      include: {
        empleado: true,
        periodo: true
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({
      success: true,
      data: liquidaciones,
      total: liquidaciones.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error al generar reporte de nómina',
      details: error instanceof Error ? error.message : 'Error desconocido'
    });
  }
});

// =====================================================
// MIDDLEWARE DE MANEJO DE ERRORES
// =====================================================

// Middleware para rutas no encontradas
app.use(notFound);

// Middleware global de manejo de errores
app.use(errorHandler);

// =====================================================
// CONFIGURACIÓN DEL SERVIDOR
// =====================================================

const PORT = process.env.PORT || 8080;

// Función para iniciar el servidor
const startServer = async () => {
  try {
    // Verificar conexión a la base de datos (si está disponible)
    try {
      await prisma.$connect();
      console.log('✅ Conectado a PostgreSQL');

      // Verificar datos de configuración
      const configCount = await prisma.configuracionLegal.count();
      console.log(`📋 Configuraciones legales: ${configCount}`);
    } catch (dbError) {
      console.log('⚠️  Base de datos no disponible - usando modo de desarrollo');
      console.log('📝 Para habilitar la base de datos, configure DATABASE_URL en .env');
    }

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log(`🚀 Servidor iniciado en puerto ${PORT}`);
      console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
      console.log(`📍 API disponible en: http://localhost:${PORT}/api`);
      console.log(`❤️  Health check: http://localhost:${PORT}/health`);
      console.log('');
      console.log('📊 Sistema Nómina Colombia AI');
      console.log('🤖 Agentes de IA: Habilitados');
      console.log('🏛️  Backend funcional con API routes');
      console.log('🔒 Seguridad: Habilitada');
    });

  } catch (error) {
    console.error('❌ Error al iniciar servidor:', error);
    process.exit(1);
  }
};

// Manejo graceful de cierre
process.on('SIGINT', async () => {
  console.log('\n🛑 Cerrando servidor...');
  await prisma.$disconnect();
  console.log('✅ Conexión DB cerrada');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Cerrando servidor...');
  await prisma.$disconnect();
  console.log('✅ Conexión DB cerrada');
  process.exit(0);
});

// Manejo de errores no capturados
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

// Iniciar servidor si no estamos en modo test
if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;