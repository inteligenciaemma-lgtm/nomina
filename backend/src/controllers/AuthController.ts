/**
 * CONTROLADOR DE AUTENTICACIÓN
 * Maneja el login, logout, refresh token y gestión de usuarios
 */

import { Request, Response } from 'express';
import Joi from 'joi';
import { Usuario } from '../models/Usuario';
import { emailService } from '../services/emailService';
import {
  LoginCredentials,
  RegisterData,
  AuthResponse,
  UserRole,
  ChangePasswordData,
  AuthErrorCode
} from '../types/auth.types';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export class AuthController {
  /**
   * Validar esquema para login
   */
  private static loginSchema = Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Email inválido',
      'any.required': 'Email es requerido'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Contraseña debe tener al menos 6 caracteres',
      'any.required': 'Contraseña es requerida'
    })
  });

  /**
   * Validar esquema para registro
   */
  private static registerSchema = Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Email inválido',
      'any.required': 'Email es requerido'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Contraseña debe tener al menos 6 caracteres',
      'any.required': 'Contraseña es requerida'
    }),
    nombre: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Nombre debe tener al menos 2 caracteres',
      'string.max': 'Nombre no puede exceder 100 caracteres',
      'any.required': 'Nombre es requerido'
    }),
    role: Joi.string().valid(...Object.values(UserRole)).default(UserRole.EMPLEADO).messages({
      'any.only': 'Rol inválido'
    })
  });

  /**
   * Validar esquema para refresh token
   */
  private static refreshTokenSchema = Joi.object({
    refreshToken: Joi.string().required().messages({
      'any.required': 'Refresh token es requerido'
    })
  });

  /**
   * Validar esquema para cambio de contraseña
   */
  private static changePasswordSchema = Joi.object({
    currentPassword: Joi.string().required().messages({
      'any.required': 'Contraseña actual es requerida'
    }),
    newPassword: Joi.string().min(6).required().messages({
      'string.min': 'Nueva contraseña debe tener al menos 6 caracteres',
      'any.required': 'Nueva contraseña es requerida'
    })
  });

  /**
   * Login de usuario
   */
  static async login(req: Request, res: Response): Promise<void> {
    try {
      // Validar cuerpo de la petición
      const { error, value } = this.loginSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: {
            message: error.details[0].message,
            statusCode: 400
          }
        });
        return;
      }

      const credentials: LoginCredentials = value;

      // Obtener información adicional para auditoría
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.headers['user-agent'];

      // TEMPORAL: Bypass para usuarios de demostración
      // TODO: Eliminar esto cuando la base de datos esté configurada
      const demoUsers = [
        { email: 'admin@nomina.com', password: 'admin123', role: 'ADMIN', nombre: 'Super Administrador' },
        { email: 'liquidar@nomina.com', password: 'liquidar123', role: 'CONTADOR', nombre: 'Usuario de Liquidación' },
        { email: 'formulador@nomina.com', password: 'formulador123', role: 'RH', nombre: 'Usuario de Formulación' }
      ];

      const demoUser = demoUsers.find(u => u.email === credentials.email && u.password === credentials.password);

      let result;
      if (demoUser) {
        // Crear respuesta manual para demo
        const jwt = require('jsonwebtoken');
        const tokens = {
          accessToken: jwt.sign(
            { id: `demo_${demoUser.role}`, email: demoUser.email, role: demoUser.role },
            process.env.JWT_SECRET || 'fallback-secret',
            { expiresIn: '15m' }
          ),
          refreshToken: jwt.sign(
            { id: `demo_${demoUser.role}`, tokenId: Math.random().toString(36).substring(2, 15) },
            process.env.JWT_SECRET || 'fallback-secret',
            { expiresIn: '7d' }
          ),
          expiresIn: 15 * 60 * 1000,
          tokenType: 'Bearer'
        };

        result = {
          user: {
            id: `demo_${demoUser.role}`,
            email: demoUser.email,
            nombre: demoUser.nombre,
            role: demoUser.role as any,
            activo: true,
            ultimoAcceso: new Date(),
            created_at: new Date(),
            updated_at: new Date()
          },
          tokens
        };
      } else {
        // Realizar login normal para otros usuarios
        result = await Usuario.login(credentials, ipAddress, userAgent);
      }

      // Respuesta exitosa
      const response: AuthResponse = {
        success: true,
        data: {
          user: result.user,
          accessToken: result.tokens.accessToken,
          refreshToken: result.tokens.refreshToken,
          expiresIn: result.tokens.expiresIn
        }
      };

      // Establecer cookies con el dominio correcto
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
        domain: process.env.NODE_ENV === 'production' ? '.agentesia.cloud' : undefined
      };

      res.cookie('token', result.tokens.accessToken, {
        ...cookieOptions,
        maxAge: result.tokens.expiresIn
      });

      res.cookie('refreshToken', result.tokens.refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 días
      });

      res.status(200).json(response);

    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            message: error.message,
            code: error.code,
            statusCode: error.statusCode
          }
        });
        return;
      }

      console.error('Error en login:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Registro de nuevo usuario
   */
  static async register(req: Request, res: Response): Promise<void> {
    try {
      // Validar cuerpo de la petición
      const { error, value } = this.registerSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: {
            message: error.details[0].message,
            statusCode: 400
          }
        });
        return;
      }

      const registerData: RegisterData = value;

      // Crear usuario
      const newUser = await Usuario.crear(registerData);

      // Enviar correo de bienvenida
      try {
        await emailService.sendWelcomeEmail(registerData.email, registerData.nombre);
        console.log(`✅ Email de bienvenida enviado a ${registerData.email}`);
      } catch (emailError) {
        console.error('⚠️  Error al enviar email de bienvenida:', emailError);
        // No fallamos la petición por problemas de email
      }

      // Respuesta exitosa (sin incluir contraseña)
      res.status(201).json({
        success: true,
        data: {
          user: newUser,
          message: 'Usuario creado exitosamente'
        }
      });

    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            message: error.message,
            statusCode: error.statusCode
          }
        });
        return;
      }

      console.error('Error en registro:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Refresh token
   */
  static async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      // Validar cuerpo de la petición
      const { error, value } = this.refreshTokenSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: {
            message: error.details[0].message,
            statusCode: 400
          }
        });
        return;
      }

      const { refreshToken } = value;

      // Realizar refresh
      const newTokens = await Usuario.refreshToken(refreshToken);

      // Actualizar cookies
      res.cookie('accessToken', newTokens.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: newTokens.expiresIn
      });

      res.cookie('refreshToken', newTokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 días
      });

      // Respuesta exitosa
      res.status(200).json({
        success: true,
        data: {
          accessToken: newTokens.accessToken,
          refreshToken: newTokens.refreshToken,
          expiresIn: newTokens.expiresIn,
          tokenType: newTokens.tokenType
        }
      });

    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            message: error.message,
            code: error.code,
            statusCode: error.statusCode
          }
        });
        return;
      }

      console.error('Error en refresh token:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Logout
   */
  static async logout(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            message: 'Usuario no autenticado',
            statusCode: 401
          }
        });
        return;
      }

      // Realizar logout
      await Usuario.logout(req.user.id);

      // Limpiar cookies
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');

      res.status(200).json({
        success: true,
        data: {
          message: 'Sesión cerrada exitosamente'
        }
      });

    } catch (error) {
      console.error('Error en logout:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Obtener perfil del usuario actual
   */
  static async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            message: 'Usuario no autenticado',
            statusCode: 401
          }
        });
        return;
      }

      // Buscar usuario completo
      const user = await Usuario.buscarPorId(req.user.id);

      if (!user) {
        res.status(404).json({
          success: false,
          error: {
            message: 'Usuario no encontrado',
            statusCode: 404
          }
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          user
        }
      });

    } catch (error) {
      console.error('Error al obtener perfil:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Cambiar contraseña
   */
  static async changePassword(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            message: 'Usuario no autenticado',
            statusCode: 401
          }
        });
        return;
      }

      // Validar cuerpo de la petición
      const { error, value } = this.changePasswordSchema.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: {
            message: error.details[0].message,
            statusCode: 400
          }
        });
        return;
      }

      const changePasswordData: ChangePasswordData = value;

      // Cambiar contraseña
      await Usuario.cambiarPassword(req.user.id, changePasswordData.currentPassword, changePasswordData.newPassword);

      res.status(200).json({
        success: true,
        data: {
          message: 'Contraseña cambiada exitosamente'
        }
      });

    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          success: false,
          error: {
            message: error.message,
            code: error.code,
            statusCode: error.statusCode
          }
        });
        return;
      }

      console.error('Error al cambiar contraseña:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Verificar estado de autenticación
   */
  static async verifyAuth(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            message: 'Usuario no autenticado',
            statusCode: 401
          }
        });
        return;
      }

      // Buscar usuario actualizado
      const user = await Usuario.buscarPorId(req.user.id);

      if (!user || !user.activo) {
        res.status(401).json({
          success: false,
          error: {
            message: 'Sesión inválida',
            statusCode: 401
          }
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          authenticated: true,
          user
        }
      });

    } catch (error) {
      console.error('Error al verificar autenticación:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Recuperación de contraseña
   */
  static async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = Joi.object({
        email: Joi.string().email().required().messages({
          'string.email': 'Email inválido',
          'any.required': 'Email es requerido'
        })
      }).validate(req.body);

      if (error) {
        res.status(400).json({
          success: false,
          error: {
            message: error.details[0].message,
            statusCode: 400
          }
        });
        return;
      }

      const { email } = value;

      // Verificar si el usuario existe
      const user = await Usuario.findByEmail(email);
      if (!user) {
        // Por seguridad, no revelamos si el email existe o no
        res.status(200).json({
          success: true,
          message: 'Si el email existe en nuestro sistema, recibirás las instrucciones para recuperar tu contraseña'
        });
        return;
      }

      // Verificar si el usuario está activo
      if (!user.activo) {
        res.status(400).json({
          success: false,
          error: {
            message: 'La cuenta está desactivada. Contacta al administrador.',
            statusCode: 400
          }
        });
        return;
      }

      // Generar token de recuperación (válido por 1 hora)
      const resetToken = await Usuario.generateResetToken(user.id);

      try {
        // Enviar email con instrucciones
        await emailService.sendPasswordResetEmail(email, resetToken);
        console.log(`✅ Email de recuperación enviado a ${email}`);
      } catch (emailError) {
        console.error('⚠️  Error al enviar email de recuperación:', emailError);
        // No fallamos la petición por problemas de email, solo registramos el error
      }

      res.status(200).json({
        success: true,
        message: 'Si el email existe en nuestro sistema, recibirás las instrucciones para recuperar tu contraseña'
      });

    } catch (error) {
      console.error('Error en recuperación de contraseña:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Restablecer contraseña
   */
  static async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { error, value } = Joi.object({
        token: Joi.string().required().messages({
          'any.required': 'Token es requerido'
        }),
        password: Joi.string().min(6).required().messages({
          'string.min': 'Contraseña debe tener al menos 6 caracteres',
          'any.required': 'Contraseña es requerida'
        })
      }).validate(req.body);

      if (error) {
        res.status(400).json({
          success: false,
          error: {
            message: error.details[0].message,
            statusCode: 400
          }
        });
        return;
      }

      const { token, password } = value;

      // Restablecer contraseña usando el token
      const success = await Usuario.resetPassword(token, password);

      if (!success) {
        res.status(400).json({
          success: false,
          error: {
            message: 'Token inválido o expirado',
            statusCode: 400
          }
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Contraseña restablecida exitosamente'
      });

    } catch (error) {
      console.error('Error al restablecer contraseña:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }

  /**
   * Lista de usuarios (solo para admin)
   */
  static async getUsers(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user || req.user.role !== UserRole.ADMIN) {
        res.status(403).json({
          success: false,
          error: {
            message: 'Permisos insuficientes',
            statusCode: 403
          }
        });
        return;
      }

      // Aquí podrías implementar la lógica para listar usuarios
      // Por ahora, retornamos un mensaje indicando que la función está disponible
      res.status(200).json({
        success: true,
        data: {
          message: 'Función de listado de usuarios disponible',
          users: []
        }
      });

    } catch (error) {
      console.error('Error al listar usuarios:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Error interno del servidor',
          statusCode: 500
        }
      });
    }
  }
}