/**
 * RUTAS DE AUTENTICACIÓN
 * Endpoints para login, logout, refresh token y gestión de usuarios
 */

import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import {
  validateToken,
  requireAdmin,
  authRateLimit,
  auditLog
} from '../middleware/auth';

const router = Router();

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Iniciar sesión
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: admin@nomina.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: password123
 *     responses:
 *       200:
 *         description: Login exitoso
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: Credenciales inválidas
 */
router.post('/login',
  authRateLimit,
  auditLog('USER_LOGIN'),
  AuthController.login.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Registrar nuevo usuario
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - nombre
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@nomina.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: password123
 *               nombre:
 *                 type: string
 *                 example: Juan Pérez
 *               role:
 *                 type: string
 *                 enum: [ADMIN, CONTADOR, RH, EMPLEADO]
 *                 example: EMPLEADO
 *     responses:
 *       201:
 *         description: Usuario creado exitosamente
 *       400:
 *         description: Datos inválidos
 *       409:
 *         description: Email ya registrado
 */
router.post('/register',
  authRateLimit,
  auditLog('USER_REGISTER'),
  AuthController.register.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refrescar token de acceso
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *                 description: Token de refresco
 *     responses:
 *       200:
 *         description: Tokens refrescados exitosamente
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: Refresh token inválido o expirado
 */
router.post('/refresh',
  authRateLimit,
  auditLog('TOKEN_REFRESH'),
  AuthController.refreshToken.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Cerrar sesión
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sesión cerrada exitosamente
 *       401:
 *         description: No autenticado
 */
router.post('/logout',
  validateToken,
  auditLog('USER_LOGOUT'),
  AuthController.logout.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/profile:
 *   get:
 *     summary: Obtener perfil del usuario actual
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil del usuario
 *       401:
 *         description: No autenticado
 *       404:
 *         description: Usuario no encontrado
 */
router.get('/profile',
  validateToken,
  auditLog('PROFILE_ACCESS'),
  AuthController.getProfile.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/verify:
 *   get:
 *     summary: Verificar estado de autenticación
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estado de autenticación verificado
 *       401:
 *         description: No autenticado
 */
router.get('/verify',
  validateToken,
  auditLog('AUTH_VERIFY'),
  AuthController.verifyAuth.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/change-password:
 *   put:
 *     summary: Cambiar contraseña
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *                 description: Contraseña actual
 *               newPassword:
 *                 type: string
 *                 format: password
 *                 description: Nueva contraseña (mínimo 6 caracteres)
 *     responses:
 *       200:
 *         description: Contraseña cambiada exitosamente
 *       400:
 *         description: Datos inválidos
 *       401:
 *         description: No autenticado o contraseña actual inválida
 */
router.put('/change-password',
  validateToken,
  auditLog('PASSWORD_CHANGE'),
  AuthController.changePassword.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Solicitar recuperación de contraseña
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@nomina.com
 *     responses:
 *       200:
 *         description: Instrucciones enviadas (por seguridad, siempre responde 200)
 *       400:
 *         description: Email inválido o cuenta desactivada
 */
router.post('/forgot-password',
  authRateLimit,
  auditLog('PASSWORD_RESET_REQUEST'),
  AuthController.forgotPassword.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Restablecer contraseña con token
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *                 description: Token de recuperación
 *               password:
 *                 type: string
 *                 format: password
 *                 description: Nueva contraseña (mínimo 6 caracteres)
 *     responses:
 *       200:
 *         description: Contraseña restablecida exitosamente
 *       400:
 *         description: Token inválido, expirado o contraseña inválida
 */
router.post('/reset-password',
  authRateLimit,
  auditLog('PASSWORD_RESET'),
  AuthController.resetPassword.bind(AuthController)
);

/**
 * @swagger
 * /api/auth/users:
 *   get:
 *     summary: Listar usuarios (solo admin)
 *     tags: [Autenticación]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de usuarios
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Permisos insuficientes
 */
router.get('/users',
  validateToken,
  requireAdmin,
  auditLog('USERS_LIST'),
  AuthController.getUsers.bind(AuthController)
);

/**
 * Rutas de salud para autenticación
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'authentication',
    timestamp: new Date().toISOString(),
    features: [
      'JWT Tokens',
      'Refresh Tokens',
      'Role-Based Access Control (RBAC)',
      'Password Hashing (bcrypt)',
      'Rate Limiting',
      'Account Lockout',
      'Audit Logging'
    ]
  });
});

export default router;