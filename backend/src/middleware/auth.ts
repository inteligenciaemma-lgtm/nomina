/**
 * MIDDLEWARE DE AUTENTICACIÓN Y AUTORIZACIÓN COMPLETO
 * Sistema JWT con refresh tokens, RBAC y seguridad avanzada
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Usuario } from '../models/Usuario';
import { AppError } from './errorHandler';
import { AuthRequest as IAuthRequest, AuthPayload, UserRole, ROLE_PERMISSIONS, AuthErrorCode } from '../types/auth.types';

export interface AuthRequest extends IAuthRequest {
  user?: AuthPayload;
}

/**
 * Validar API Key para endpoints internos
 */
export const validateApiKey = (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'API Key requerida',
        statusCode: 401
      }
    });
  }

  if (apiKey !== process.env.API_KEY) {
    return res.status(401).json({
      success: false,
      error: {
        message: 'API Key inválida',
        statusCode: 401
      }
    });
  }

  next();
};

/**
 * Validar JWT Token (Access Token)
 */
export const validateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError('Token de autorización requerido', 401, AuthErrorCode.INVALID_TOKEN);
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new AppError('Formato de token inválido. Se espera: Bearer <token>', 401, AuthErrorCode.INVALID_TOKEN);
    }

    // Verificar token con el modelo Usuario
    const decoded = await Usuario.verificarToken(token);
    req.user = decoded;

    // Agregar información de la petición para auditoría (no modificamos el payload del token)
    // req.user permanece con solo la información del token

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        success: false,
        error: {
          message: error.message,
          code: error.code,
          statusCode: error.statusCode
        }
      });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Token inválido',
          code: AuthErrorCode.INVALID_TOKEN,
          statusCode: 401
        }
      });
    }

    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Token expirado',
          code: AuthErrorCode.TOKEN_EXPIRED,
          statusCode: 401
        }
      });
    }

    next(error);
  }
};

/**
 * Validar Refresh Token
 */
export const validateRefreshToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new AppError('Refresh token requerido', 401, AuthErrorCode.INVALID_REFRESH_TOKEN);
    }

    // El middleware de refresh token se usa en el controlador
    req.body.refreshToken = refreshToken;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        success: false,
        error: {
          message: error.message,
          code: error.code,
          statusCode: error.statusCode
        }
      });
    }
    next(error);
  }
};

/**
 * Validar roles específicos (RBAC básico)
 */
export const requireRole = (roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Usuario no autenticado', 401, AuthErrorCode.INVALID_TOKEN);
    }

    if (!roles.includes(req.user.role)) {
      throw new AppError('Permisos insuficientes', 403, AuthErrorCode.INSUFFICIENT_PERMISSIONS);
    }

    next();
  };
};

/**
 * Validar permisos específicos (RBAC avanzado)
 */
export const requirePermission = (permission: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Usuario no autenticado', 401, AuthErrorCode.INVALID_TOKEN);
    }

    const userPermissions = ROLE_PERMISSIONS[req.user.role];
    if (!userPermissions || !userPermissions.includes(permission)) {
      throw new AppError('Permisos insuficientes', 403, AuthErrorCode.INSUFFICIENT_PERMISSIONS);
    }

    next();
  };
};

/**
 * Validar que el usuario sea ADMIN
 */
export const requireAdmin = requireRole([UserRole.ADMIN]);

/**
 * Validar que el usuario sea ADMIN o CONTADOR
 */
export const requireAdminOrContador = requireRole([UserRole.ADMIN, UserRole.CONTADOR]);

/**
 * Validar que el usuario sea ADMIN, CONTADOR o RH
 */
export const requireAdminOrContadorOrRH = requireRole([UserRole.ADMIN, UserRole.CONTADOR, UserRole.RH]);

/**
 * Middleware para rutas públicas (opcional)
 */
export const optionalAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = await Usuario.verificarToken(token);
        req.user = decoded;
      } catch (error) {
        // Si el token es inválido, simplemente continuamos sin autenticación
        console.log('Token inválido en ruta pública, continuando sin autenticación');
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware para verificar si el usuario es propietario del recurso
 */
export const requireOwnership = (resourceParam: string = 'id') => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Usuario no autenticado', 401, AuthErrorCode.INVALID_TOKEN);
    }

    // Si es ADMIN, tiene acceso a todo
    if (req.user.role === UserRole.ADMIN) {
      return next();
    }

    const resourceOwnerId = req.params[resourceParam];

    // Verificar si el usuario está intentando acceder a su propio recurso
    if (req.user.id === resourceOwnerId) {
      return next();
    }

    // Verificar permisos específicos para roles
    if (req.user.role === UserRole.RH || req.user.role === UserRole.CONTADOR) {
      // Estos roles pueden acceder a ciertos recursos de otros usuarios
      // pero no necesariamente todos
      return next();
    }

    throw new AppError('No tienes permiso para acceder a este recurso', 403, AuthErrorCode.INSUFFICIENT_PERMISSIONS);
  };
};

/**
 * Middleware para rate limiting específico de autenticación
 */
export const authRateLimit = (req: Request, res: Response, next: NextFunction) => {
  // Aquí podrías implementar rate limiting específico para endpoints de auth
  // Por ahora, delegamos al rate limiting general
  next();
};

/**
 * Middleware para validar el estado de la cuenta
 */
export const validateAccountStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new AppError('Usuario no autenticado', 401, AuthErrorCode.INVALID_TOKEN);
    }

    const usuario = await Usuario.buscarPorId(req.user.id);

    if (!usuario) {
      throw new AppError('Usuario no encontrado', 404, AuthErrorCode.USER_NOT_FOUND);
    }

    if (!usuario.activo) {
      throw new AppError('Cuenta de usuario inactiva', 401, AuthErrorCode.USER_INACTIVE);
    }

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        success: false,
        error: {
          message: error.message,
          code: error.code,
          statusCode: error.statusCode
        }
      });
    }
    next(error);
  }
};

/**
 * Middleware para logging de auditoría
 */
export const auditLog = (action: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const startTime = Date.now();

    // Sobrescribir res.end para registrar la respuesta
    const originalEnd = res.end;
    (res.end as any) = function(this: Response, chunk?: any, encoding?: any) {
      const responseTime = Date.now() - startTime;

      // Registrar la acción para auditoría
      console.log(`AUDIT: ${action} - User: ${req.user?.id || 'anonymous'} - IP: ${req.ip} - Status: ${res.statusCode} - Time: ${responseTime}ms`);

      originalEnd.call(this, chunk, encoding);
    };

    next();
  };
};

/**
 * Middleware para verificar CORS para autenticación
 */
export const validateAuthCors = (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;

  // Lista de orígenes permitidos para autenticación
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'https://nomina.agentesia.cloud'
  ];

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  next();
};