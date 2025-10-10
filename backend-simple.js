const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = 8080;
const JWT_SECRET = 'nomina-agentesia-cloud-production-jwt-secret-key-2025';

// Database connection
const pool = new Pool({
  user: 'nomina_user',
  host: 'database',
  database: 'nomina_colombia',
  password: 'nomina_secure_2024',
  port: 5432,
});

// Middleware
app.use(cors({
  origin: 'https://nomina.agentesia.cloud',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API routes with /api prefix
const apiRouter = express.Router();

// Login endpoint
apiRouter.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    // Find user by email
    const result = await pool.query(
      'SELECT id, email, password, nombre, role, activo FROM usuarios WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0 || !result.rows[0].activo) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const user = result.rows[0];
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
    await pool.query(
      'UPDATE usuarios SET "ultimoAcceso" = $1, "refreshToken" = $2, "refreshTokenExpira" = $3 WHERE id = $4',
      [new Date(), refreshToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), user.id]
    );

    // Set httpOnly cookies
    res.cookie('auth_token', accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
      path: '/'
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/'
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          nombre: user.nombre,
          role: user.role,
          activo: user.activo
        },
        accessToken,
        refreshToken,
        expiresIn: 900
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// Profile endpoint
apiRouter.get('/auth/profile', async (req, res) => {
  try {
    // Try to get token from cookies first, then from header
    let token = req.cookies?.auth_token;

    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }

    if (!token) {
      return res.status(401).json({ error: 'Token no proporcionado' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);

    const result = await pool.query(
      'SELECT id, email, nombre, role, activo, "ultimoAcceso" FROM usuarios WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0 || !result.rows[0].activo) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }

    const user = result.rows[0];
    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        role: user.role,
        activo: user.activo,
        ultimoAcceso: user.ultimo_acceso
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(401).json({ error: 'Token inválido' });
  }
});

// Dashboard stats endpoint
apiRouter.get('/dashboard/stats', async (req, res) => {
  try {
    // Simple stats for demo
    const stats = {
      totalEmpleados: 6,
      nominasActivas: 2,
      totalPagado: 25000000,
      pendientes: 1
    };
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

// Empleados endpoints
apiRouter.get('/empleados', async (req, res) => {
  try {
    const empleados = [
      {
        id: 'emp001',
        nombres: 'María',
        apellidos: 'García Rodríguez',
        email: 'maria.garcia@nomina.com',
        cargo: 'Contadora Senior',
        departamento: 'Contabilidad',
        salario: 3500000,
        fechaContratacion: '2022-03-15',
        activo: true,
        ciudad: 'Bogotá'
      },
      {
        id: 'emp002',
        nombres: 'Carlos Andrés',
        apellidos: 'Martínez',
        email: 'carlos.martinez@nomina.com',
        cargo: 'Desarrollador Full Stack',
        departamento: 'Tecnología',
        salario: 4200000,
        fechaContratacion: '2021-07-20',
        activo: true,
        ciudad: 'Medellín'
      },
      {
        id: 'emp003',
        nombres: 'Laura Elena',
        apellidos: 'Díaz',
        email: 'laura.diaz@nomina.com',
        cargo: 'Gerente de RRHH',
        departamento: 'Recursos Humanos',
        salario: 4800000,
        fechaContratacion: '2020-01-10',
        activo: true,
        ciudad: 'Bogotá'
      },
      {
        id: 'emp004',
        nombres: 'Javier Fernando',
        apellidos: 'López',
        email: 'javier.lopez@nomina.com',
        cargo: 'Analista de Nómina',
        departamento: 'Contabilidad',
        salario: 2800000,
        fechaContratacion: '2023-02-01',
        activo: true,
        ciudad: 'Cali'
      },
      {
        id: 'emp005',
        nombres: 'Ana María',
        apellidos: 'González',
        email: 'ana.gonzalez@nomina.com',
        cargo: 'Asistente Administrativa',
        departamento: 'Administración',
        salario: 1800000,
        fechaContratacion: '2023-06-15',
        activo: true,
        ciudad: 'Bogotá'
      },
      {
        id: 'emp006',
        nombres: 'Roberto Carlos',
        apellidos: 'Silva',
        email: 'roberto.silva@nomina.com',
        cargo: 'Tesorero',
        departamento: 'Finanzas',
        salario: 3800000,
        fechaContratacion: '2019-11-05',
        activo: true,
        ciudad: 'Bogotá'
      }
    ];

    res.json({ success: true, data: empleados });
  } catch (error) {
    console.error('Empleados error:', error);
    res.status(500).json({ error: 'Error al obtener empleados' });
  }
});

// Nómina endpoints
apiRouter.get('/nomina/periodos', async (req, res) => {
  try {
    const periodos = [
      {
        id: 'per001',
        nombre: 'Noviembre 2024',
        año: 2024,
        mes: 11,
        tipo: 'MENSUAL',
        estado: 'COMPLETADO',
        fechaInicio: '2024-11-01',
        fechaFin: '2024-11-30',
        totalEmpleados: 6,
        totalNomina: 18500000,
        fechaProceso: '2024-12-05T10:30:00Z',
        fechaProcesamiento: '2024-12-05T10:30:00Z',
        createdAt: '2024-11-01T00:00:00Z',
        updatedAt: '2024-12-05T10:30:00Z'
      },
      {
        id: 'per002',
        nombre: 'Diciembre 2024',
        año: 2024,
        mes: 12,
        tipo: 'MENSUAL',
        estado: 'COMPLETADO',
        fechaInicio: '2024-12-01',
        fechaFin: '2024-12-31',
        totalEmpleados: 6,
        totalNomina: 20500000,
        fechaProceso: '2025-01-05T09:15:00Z',
        fechaProcesamiento: '2025-01-05T09:15:00Z',
        createdAt: '2024-12-01T00:00:00Z',
        updatedAt: '2025-01-05T09:15:00Z'
      },
      {
        id: 'per003',
        nombre: 'Enero 2025',
        año: 2025,
        mes: 1,
        tipo: 'MENSUAL',
        estado: 'PROCESANDO',
        fechaInicio: '2025-01-01',
        fechaFin: '2025-01-31',
        totalEmpleados: 6,
        totalNomina: 18500000,
        fechaProcesamiento: null,
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-15T14:20:00Z'
      }
    ];

    res.json({ success: true, data: periodos });
  } catch (error) {
    console.error('Periodos nómina error:', error);
    res.status(500).json({ error: 'Error al obtener períodos de nómina' });
  }
});

// Reportes endpoint
apiRouter.get('/reportes/general', async (req, res) => {
  try {
    const reporte = {
      periodo: 'Enero 2025',
      totales: {
        totalEmpleados: 6,
        totalNomina: 18500000,
        totalPrestaciones: 4250000,
        totalSeguridadSocial: 3520000,
        totalParafiscales: 925000,
        totalRetenciones: 1850000
      },
        porDepartamento: [
        {
          departamento: 'Contabilidad',
          empleados: 2,
          totalSalarios: 6300000
        },
        {
          departamento: 'Tecnología',
          empleados: 1,
          totalSalarios: 4200000
        },
        {
          departamento: 'Recursos Humanos',
          empleados: 1,
          totalSalarios: 4800000
        },
        {
          departamento: 'Administración',
          empleados: 1,
          totalSalarios: 1800000
        },
        {
          departamento: 'Finanzas',
          empleados: 1,
          totalSalarios: 3800000
        }
      ]
    };

    res.json({ success: true, data: reporte });
  } catch (error) {
    console.error('Reportes error:', error);
    res.status(500).json({ error: 'Error al generar reporte' });
  }
});

// Estadísticas endpoint
apiRouter.get('/estadisticas/avanzadas', async (req, res) => {
  try {
    const estadisticas = {
      crecimientoMensual: [
        { mes: 'Ago 2024', total: 17500000 },
        { mes: 'Sep 2024', total: 17800000 },
        { mes: 'Oct 2024', total: 18100000 },
        { mes: 'Nov 2024', total: 18500000 },
        { mes: 'Dic 2024', total: 20500000 },
        { mes: 'Ene 2025', total: 18500000 }
      ],
      distribucionSalarios: [
        { rango: '<$2M', cantidad: 1, porcentaje: 16.7 },
        { rango: '$2M-$3M', cantidad: 2, porcentaje: 33.3 },
        { rango: '$3M-$4M', cantidad: 2, porcentaje: 33.3 },
        { rango: '>$4M', cantidad: 1, porcentaje: 16.7 }
      ],
      rotacion: {
        ultimoAnio: 0.08,
        promedioIndustria: 0.15
      },
      productividad: {
        ingresosPorEmpleado: 12500000,
        meta: 15000000
      }
    };

    res.json({ success: true, data: estadisticas });
  } catch (error) {
    console.error('Estadísticas error:', error);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

// Use API routes with /api prefix
app.use('/api', apiRouter);

// Start server
const startServer = async () => {
  try {
    await pool.connect();
    console.log('Database connected successfully');

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`📊 API endpoints: http://localhost:${PORT}/api`);
      console.log('');
      console.log('🏛️  Sistema Nómina Colombia AI - Backend Simplificado');
      console.log('🔒 Seguridad: JWT, CORS habilitado');
      console.log('📦 Base de datos: PostgreSQL directa');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();