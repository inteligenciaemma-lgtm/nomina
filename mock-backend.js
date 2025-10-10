const express = require('express');
const cors = require('cors');
const app = express();
const port = 4001;

app.use(cors());
app.use(express.json());

// Usuarios de demostración
const demoUsers = [
  {
    id: '1',
    email: 'admin@nomina.com',
    nombre: 'Administrador',
    role: 'ADMIN',
    activo: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    email: 'contador@nomina.com',
    nombre: 'Contador',
    role: 'CONTADOR',
    activo: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  },
  {
    id: '3',
    email: 'rh@nomina.com',
    nombre: 'Recursos Humanos',
    role: 'RH',
    activo: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  }
];

// Health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend mock funcionando' });
});

// Login endpoint
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;

  const user = demoUsers.find(u => u.email === email);

  if (user && password === 'password123') {
    res.json({
      success: true,
      data: {
        user: user,
        accessToken: 'mock_access_token_' + Date.now(),
        refreshToken: 'mock_refresh_token_' + Date.now()
      }
    });
  } else {
    res.status(401).json({
      success: false,
      error: 'Credenciales inválidas'
    });
  }
});

// Profile endpoint
app.get('/auth/profile', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    // Simular usuario logueado
    res.json({
      success: true,
      data: demoUsers[0] // Admin user
    });
  } else {
    res.status(401).json({
      success: false,
      error: 'No autorizado'
    });
  }
});

// Dashboard stats
app.get('/dashboard/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      totalEmpleados: 45,
      empleadosActivos: 42,
      nominasPendientes: 3,
      nominasProcesadas: 12,
      totalNominaMes: 85000000,
      crecimientoEmpleados: 12.5
    }
  });
});

// Refresh token
app.post('/auth/refresh', (req, res) => {
  const { refreshToken } = req.body;

  if (refreshToken && refreshToken.startsWith('mock_refresh_token_')) {
    res.json({
      success: true,
      data: {
        accessToken: 'mock_access_token_' + Date.now(),
        refreshToken: 'mock_refresh_token_' + Date.now()
      }
    });
  } else {
    res.status(401).json({
      success: false,
      error: 'Token inválido'
    });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Backend mock corriendo en puerto ${port}`);
  console.log(`Health: http://localhost:${port}/health`);
  console.log(`API: http://localhost:${port}/api`);
});