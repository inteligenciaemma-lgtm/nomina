import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';
import dotenv from 'dotenv';
import { getDashboardStats, getRecentActivity, getSystemStatus } from './routes/dashboard';
import { EmpleadosController } from './routes/empleados-fixed';

// Configurar variables de entorno
const env = process.env.NODE_ENV || 'development';
console.log(`Loading environment for: ${env}`);
dotenv.config({ path: `.env.${env}` });

const app = express();
const PORT = process.env.PORT || 8080;
const prisma = new PrismaClient();
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);
const empleadosController = new EmpleadosController();

// API routes with /api prefix
const apiRouter = express.Router();

// Middleware
app.use(cors());
app.use(express.json());

// Use API routes with /api prefix
app.use('/api', apiRouter);

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'nomina-agentesia-cloud-production-jwt-secret-key-2025';

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Middleware de autenticación
const authenticate = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ success: false, error: 'Token no proporcionado' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Token inválido' });
  }
};

// Login endpoint
apiRouter.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    // Find user by email
    const user = await prisma.usuario.findUnique({
      where: { email }
    });

    if (!user || !user.activo) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const passwordValida = await bcrypt.compare(password, user.password);
    if (!passwordValida) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Update last access
    const refreshTokenExpira = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.usuario.update({
      where: { id: user.id },
      data: {
        ultimoAcceso: new Date(),
        refreshToken,
        refreshTokenExpira,
        intentosFallidos: 0,
        bloqueadoHasta: null
      }
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          nombre: user.nombre,
          role: user.role,
          activo: user.activo,
          ultimoAcceso: user.ultimoAcceso || new Date(),
          createdAt: user.created_at,
          updatedAt: user.updated_at
        },
        token: accessToken,
        refreshToken,
        expiresIn: 900
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// Profile endpoint
apiRouter.get('/auth/profile', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token no proporcionado' });
    }

    const token = authHeader.substring(7);

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      const user = await prisma.usuario.findUnique({
        where: { id: decoded.userId }
      });

      if (!user || !user.activo) {
        return res.status(401).json({ error: 'Usuario no encontrado' });
      }

      res.json({
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        role: user.role,
        activo: user.activo,
        ultimoAcceso: user.ultimoAcceso,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      });
    } catch (error) {
      return res.status(401).json({ error: 'Token inválido' });
    }
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Verify endpoint
apiRouter.get('/auth/verify', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token no proporcionado' });
    }

    const token = authHeader.substring(7);

    try {
      jwt.verify(token, JWT_SECRET);
      res.json({ valid: true });
    } catch (error) {
      return res.status(401).json({ error: 'Token inválido' });
    }
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Logout endpoint
apiRouter.post('/auth/logout', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as { userId?: string };
        if (decoded?.userId) {
          await prisma.usuario.update({
            where: { id: decoded.userId },
            data: {
              refreshToken: null,
              refreshTokenExpira: null
            }
          });
        }
      } catch (error) {
        console.warn('Logout token inválido:', error);
      }
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Recuperar contraseña endpoint
apiRouter.post('/auth/recuperar-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'El correo electrónico es requerido'
      });
    }

    // Find user by email
    const user = await prisma.usuario.findUnique({
      where: { email }
    });

    // Always return success to prevent email enumeration attacks
    if (user && user.activo) {
      // Generate reset token
      const resetToken = jwt.sign(
        { userId: user.id, type: 'password-reset' },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      // TODO: Add resetToken and resetTokenExpira fields to Usuario model
      // Update user with reset token
      // await prisma.usuario.update({
      //   where: { id: user.id },
      //   data: {
      //     resetToken,
      //     resetTokenExpira: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
      //   }
      // });

      console.log(`🔗 Reset token generated for ${email}: ${resetToken}`);
      // En producción, aquí se enviaría el correo electrónico
      console.log(`📧 Recovery email would be sent to ${email}`);
    }

    res.json({
      success: true,
      message: 'Si el correo electrónico está registrado, recibirás instrucciones para recuperar tu contraseña.'
    });
  } catch (error) {
    console.error('Password recovery error:', error);
    res.status(500).json({
      success: false,
      error: 'Error al procesar la solicitud'
    });
  }
});

// Dashboard endpoints (protegidas)
apiRouter.get('/dashboard/stats', authenticate, getDashboardStats);
apiRouter.get('/dashboard/activity', authenticate, getRecentActivity);
apiRouter.get('/dashboard/status', authenticate, getSystemStatus);

// Stats endpoints
apiRouter.get('/empleados/stats', empleadosController.obtenerEstadisticas.bind(empleadosController));

// Configuración legal
apiRouter.get('/configuracion-legal', async (req, res) => {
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

// Crear período de nómina
apiRouter.post('/nomina/periodos', async (req, res) => {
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

// Obtener períodos de nómina
apiRouter.get('/nomina/periodos', async (req, res) => {
  try {
    const periodos = await prisma.periodoNomina.findMany({
      orderBy: { created_at: 'desc' }
    });

    res.json({
      success: true,
      data: periodos,
      total: periodos.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error al obtener períodos',
      details: error instanceof Error ? error.message : 'Error desconocido'
    });
  }
});

// Reportes de nómina
apiRouter.get('/reportes/nomina', async (req, res) => {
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

apiRouter.get('/nominas/stats', async (req, res) => {
  try {
    const nominas = await prisma.liquidacionNomina.findMany({
      where: { estado: 'PROCESADO' },
      include: {
        periodo: true
      }
    });

    const pendientes = await prisma.liquidacionNomina.count({
      where: { estado: 'BORRADOR' }
    });

    const procesadas = nominas.length;
    const totalMensual = nominas.reduce((sum, nomina) => sum + Number(nomina.netoAPagar), 0);

    res.json({
      pendientes,
      procesadas,
      totalMensual,
      ultimoProceso: nominas.length > 0 ? nominas[0].updated_at : null
    });
  } catch (error) {
    console.error('Nominas stats error:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

// Seed demo users and employees
apiRouter.post('/auth/seed', async (req, res) => {
  try {
    // Temporalmente permitido en producción para configurar usuarios demo
    // if (process.env.NODE_ENV === 'production') {
    //   return res.status(403).json({
    //     success: false,
    //     error: 'Operación no permitida en producción'
    //   });
    // }

    const demoUsers = [
      {
        email: 'admin@nomina.com',
        password: 'admin123',
        nombre: 'Administrador',
        role: Role.ADMIN
      },
      {
        email: 'liquidar@nomina.com',
        password: 'liquidar123',
        nombre: 'Liquidador',
        role: Role.CONTADOR
      },
      {
        email: 'formulador@nomina.com',
        password: 'formulador123',
        nombre: 'Formulador',
        role: Role.RH
      }
    ];

    for (const userData of demoUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, BCRYPT_ROUNDS);
      await prisma.usuario.upsert({
        where: { email: userData.email },
        update: {
          password: hashedPassword,
          nombre: userData.nombre,
          role: userData.role,
          activo: true
        },
        create: {
          email: userData.email,
          password: hashedPassword,
          nombre: userData.nombre,
          role: userData.role,
          activo: true
        }
      });
    }

    // Crear empleados de demostración
    const demoEmpleados = [
      {
        identificacion: '123456789',
        tipoIdentificacion: 'CC',
        nombres: 'Juan Carlos',
        apellidos: 'Pérez Gómez',
        fechaNacimiento: new Date('1985-03-15'),
        fechaIngreso: new Date('2023-01-15'),
        cargo: 'Desarrollador Senior',
        salarioBase: 4500000,
        tipoContrato: 'INDEFINIDO',
        centroCosto: 'TI',
        eps: 'SURA',
        afp: 'Porvenir',
        ccf: 'FENALCO',
        nivelRiesgoARL: 3,
        activo: true
      },
      {
        identificacion: '987654321',
        tipoIdentificacion: 'CC',
        nombres: 'María Fernanda',
        apellidos: 'Rodríguez López',
        fechaNacimiento: new Date('1990-07-20'),
        fechaIngreso: new Date('2023-02-01'),
        cargo: 'Diseñadora UX/UI',
        salarioBase: 3800000,
        tipoContrato: 'INDEFINIDO',
        centroCosto: 'TI',
        eps: 'SURA',
        afp: 'Colpensiones',
        ccf: 'FENALCO',
        nivelRiesgoARL: 2,
        activo: true
      },
      {
        identificacion: '456789123',
        tipoIdentificacion: 'CC',
        nombres: 'Pedro Luis',
        apellidos: 'Martínez Torres',
        fechaNacimiento: new Date('1988-11-10'),
        fechaIngreso: new Date('2023-03-15'),
        cargo: 'Contador',
        salarioBase: 4200000,
        tipoContrato: 'INDEFINIDO',
        centroCosto: 'CONTABILIDAD',
        eps: 'SURA',
        afp: 'Porvenir',
        ccf: 'FENALCO',
        nivelRiesgoARL: 1,
        activo: true
      }
    ];

    for (const empleadoData of demoEmpleados) {
      await prisma.empleado.upsert({
        where: { identificacion: empleadoData.identificacion },
        update: empleadoData,
        create: empleadoData
      });
    }

    res.json({ success: true, message: 'Usuarios y empleados de demo creados' });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({ error: 'Error al crear usuarios de demo' });
  }
});


// CRUD routes for empleados (protegidas)
apiRouter.get('/empleados', authenticate, empleadosController.obtenerEmpleados.bind(empleadosController));
apiRouter.get('/empleados/:id', authenticate, empleadosController.obtenerEmpleado.bind(empleadosController));
apiRouter.post('/empleados', authenticate, empleadosController.crearEmpleado.bind(empleadosController));
apiRouter.put('/empleados/:id', authenticate, empleadosController.actualizarEmpleado.bind(empleadosController));
apiRouter.delete('/empleados/:id', authenticate, empleadosController.eliminarEmpleado.bind(empleadosController));

apiRouter.get('/nomina/liquidaciones', async (req, res) => {
  try {
    const liquidaciones = await prisma.liquidacionNomina.findMany({
      include: {
        empleado: true,
        periodo: true
      },
      orderBy: { created_at: 'desc' }
    });
    res.json(liquidaciones);
  } catch (error) {
    console.error('Error fetching liquidaciones:', error);
    res.status(500).json({ error: 'Error al obtener liquidaciones' });
  }
});

// Start server
const startServer = async () => {
  try {
    await prisma.$connect();
    console.log('Database connected successfully');

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`📊 API endpoints: http://localhost:${PORT}/api`);
      console.log('');
      console.log('🏛️  Sistema Nómina Colombia AI - Backend');
      console.log('🤖 Agentes de IA: Habilitados');
      console.log('🏦 Base de datos: Prisma + PostgreSQL');
      console.log('🔒 Seguridad: JWT, CORS habilitado');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
