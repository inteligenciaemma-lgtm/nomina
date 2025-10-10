const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 8080;

// Middleware
app.use(cors({
  origin: 'https://nomina.agentesia.cloud',
  credentials: true
}));
app.use(express.json());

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

// Login endpoint - Simplificado
apiRouter.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    // Simular usuario para demo
    const mockUser = {
      id: 'cmfl40bi20000rbypwh78fkdjc',
      email: 'admin@nomina.com',
      nombre: 'Administrador',
      role: 'ADMIN',
      activo: true
    };

    // Generar tokens
    const jwt = require('jsonwebtoken');
    const accessToken = jwt.sign(
      {
        userId: mockUser.id,
        email: mockUser.email,
        role: mockUser.role
      },
      'nomina-agentesia-cloud-production-jwt-secret-key-2025',
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { userId: mockUser.id },
      'nomina-agentesia-cloud-production-jwt-secret-key-2025',
      { expiresIn: '7d' }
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
        user: mockUser,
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

// Profile endpoint - Simplificado (temporal sin autenticación para demo)
apiRouter.get('/auth/profile', async (req, res) => {
  try {
    // Para demo, devolver usuario sin verificar token
    // Temporal: deshabilitar verificación de token hasta que se solucione el frontend
    const mockUser = {
      id: 'cmfl40bi20000rbypwh78fkdjc',
      email: 'admin@nomina.com',
      nombre: 'Administrador',
      role: 'ADMIN',
      activo: true,
      ultimoAcceso: new Date().toISOString()
    };

    res.json({
      success: true,
      data: mockUser
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Error interno del servidor' });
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
        tipoDocumento: 'CC',
        numeroDocumento: '123456789',
        email: 'maria.garcia@nomina.com',
        telefono: '3012345678',
        direccion: 'Calle 123 #45-67',
        fechaNacimiento: '1985-03-15',
        fechaContratacion: '2022-03-15',
        salario: 3500000,
        auxilioTransporte: 200000,
        activo: true,
        cargo: 'Contadora Senior',
        departamento: 'Contabilidad',
        ciudad: 'Bogotá',
        banco: 'Banco de Bogotá',
        tipoCuenta: 'AHORROS',
        numeroCuenta: '001123456789'
      },
      {
        id: 'emp002',
        nombres: 'Carlos Andrés',
        apellidos: 'Martínez',
        tipoDocumento: 'CC',
        numeroDocumento: '987654321',
        email: 'carlos.martinez@nomina.com',
        telefono: '3029876543',
        direccion: 'Carrera 78 #90-12',
        fechaNacimiento: '1990-07-20',
        fechaContratacion: '2021-07-20',
        salario: 4200000,
        auxilioTransporte: 200000,
        activo: true,
        cargo: 'Desarrollador Full Stack',
        departamento: 'Tecnología',
        ciudad: 'Medellín',
        banco: 'Bancolombia',
        tipoCuenta: 'AHORROS',
        numeroCuenta: '002987654321'
      },
      {
        id: 'emp003',
        nombres: 'Laura Elena',
        apellidos: 'Díaz',
        tipoDocumento: 'CC',
        numeroDocumento: '456789123',
        email: 'laura.diaz@nomina.com',
        telefono: '3034567890',
        direccion: 'Avenida 12 #34-56',
        fechaNacimiento: '1988-01-10',
        fechaContratacion: '2020-01-10',
        salario: 4800000,
        auxilioTransporte: 200000,
        activo: true,
        cargo: 'Gerente de RRHH',
        departamento: 'Recursos Humanos',
        ciudad: 'Bogotá',
        banco: 'Davivienda',
        tipoCuenta: 'CORRIENTE',
        numeroCuenta: '003456789123'
      },
      {
        id: 'emp004',
        nombres: 'Javier Fernando',
        apellidos: 'López',
        tipoDocumento: 'CC',
        numeroDocumento: '789123456',
        email: 'javier.lopez@nomina.com',
        telefono: '3041234567',
        direccion: 'Calle 56 #78-90',
        fechaNacimiento: '1992-02-01',
        fechaContratacion: '2023-02-01',
        salario: 2800000,
        auxilioTransporte: 200000,
        activo: true,
        cargo: 'Analista de Nómina',
        departamento: 'Contabilidad',
        ciudad: 'Cali',
        banco: 'Banco Popular',
        tipoCuenta: 'AHORROS',
        numeroCuenta: '004123456789'
      },
      {
        id: 'emp005',
        nombres: 'Ana María',
        apellidos: 'González',
        tipoDocumento: 'CC',
        numeroDocumento: '321654987',
        email: 'ana.gonzalez@nomina.com',
        telefono: '3059876543',
        direccion: 'Carrera 45 #67-89',
        fechaNacimiento: '1995-06-15',
        fechaContratacion: '2023-06-15',
        salario: 1800000,
        auxilioTransporte: 200000,
        activo: true,
        cargo: 'Asistente Administrativa',
        departamento: 'Administración',
        ciudad: 'Bogotá',
        banco: 'BBVA',
        tipoCuenta: 'AHORROS',
        numeroCuenta: '005987654321'
      },
      {
        id: 'emp006',
        nombres: 'Roberto Carlos',
        apellidos: 'Silva',
        tipoDocumento: 'CC',
        numeroDocumento: '654987321',
        email: 'roberto.silva@nomina.com',
        telefono: '3065432109',
        direccion: 'Avenida 89 #12-34',
        fechaNacimiento: '1987-11-05',
        fechaContratacion: '2019-11-05',
        salario: 3800000,
        auxilioTransporte: 200000,
        activo: true,
        cargo: 'Tesorero',
        departamento: 'Finanzas',
        ciudad: 'Bogotá',
        banco: 'Citibank',
        tipoCuenta: 'CORRIENTE',
        numeroCuenta: '006543210987'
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
    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
      console.log(`📊 API endpoints: http://localhost:${PORT}/api`);
      console.log('');
      console.log('🏛️  Sistema Nómina Colombia AI - Backend Simplificado');
      console.log('🔒 Seguridad: JWT, CORS habilitado');
      console.log('📦 Base de datos: Simulación');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();