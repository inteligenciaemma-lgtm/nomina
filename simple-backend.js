const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 8080;

// API routes with /api prefix
const apiRouter = express.Router();

// Mock database
const users = [
  {
    id: '1',
    email: 'admin@nomina.com',
    password: 'admin123',
    nombre: 'Administrador',
    role: 'ADMIN',
    activo: true
  },
  {
    id: '2',
    email: 'liquidar@nomina.com',
    password: 'liquidar123',
    nombre: 'Liquidador',
    role: 'CONTADOR',
    activo: true
  },
  {
    id: '3',
    email: 'formulador@nomina.com',
    password: 'formulador123',
    nombre: 'Formulador',
    role: 'RH',
    activo: true
  }
];

// JWT Secret
const JWT_SECRET = 'nomina-agentesia-cloud-production-jwt-secret-key-2025';

// Login endpoint
apiRouter.post('/auth/login', (req, res) => {
  const { email, password } = req.body;

  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  const token = jwt.sign(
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

  res.json({
    user: {
      id: user.id,
      email: user.email,
      nombre: user.nombre,
      role: user.role,
      activo: user.activo,
      ultimoAcceso: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    },
    accessToken: token,
    refreshToken,
    expiresIn: 900
  });
});

// Profile endpoint
apiRouter.get('/auth/profile', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      id: user.id,
      email: user.email,
      nombre: user.nombre,
      role: user.role,
      activo: user.activo,
      ultimoAcceso: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    });
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido' });
  }
});

// Verify endpoint
apiRouter.get('/auth/verify', (req, res) => {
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
});

// Mock stats endpoints
apiRouter.get('/empleados/stats', (req, res) => {
  res.json({
    total: 142,
    activos: 138
  });
});

apiRouter.get('/nominas/stats', (req, res) => {
  res.json({
    pendientes: 3,
    procesadas: 12,
    totalMensual: 85000000,
    ultimoProceso: '2025-09-14T15:30:00Z'
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Middleware
app.use(cors());
app.use(express.json());

// Use API routes with /api prefix
app.use('/api', apiRouter);

app.listen(PORT, () => {
  console.log(`Backend API running on port ${PORT}`);
});