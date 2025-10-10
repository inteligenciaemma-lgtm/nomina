/**
 * MODELO DE USUARIO - SISTEMA DE AUTENTICACIÓN
 * Gestión de usuarios con Prisma ORM, hashing de contraseñas y seguridad
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../app';
import { IUsuario, UserRole, LoginCredentials, RegisterData, AuthPayload, RefreshTokenPayload, TokenInfo, AuthErrorCode } from '../types/auth.types';
import { AppError } from '../middleware/errorHandler';

export class Usuario {
  private static readonly BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12');
  private static readonly JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
  private static readonly JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
  private static readonly REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';
  private static readonly MAX_LOGIN_ATTEMPTS = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5');
  private static readonly BLOCK_DURATION_MINUTES = parseInt(process.env.BLOCK_DURATION_MINUTES || '30');

  /**
   * Crear un nuevo usuario
   */
  static async crear(data: RegisterData): Promise<IUsuario> {
    try {
      // Verificar si el email ya existe
      const usuarioExistente = await prisma.usuario.findUnique({
        where: { email: data.email }
      });

      if (usuarioExistente) {
        throw new AppError('El email ya está registrado', 400);
      }

      // Hash de la contraseña
      const passwordHash = await bcrypt.hash(data.password, this.BCRYPT_ROUNDS);

      // Crear usuario
      const nuevoUsuario = await prisma.usuario.create({
        data: {
          email: data.email,
          password: passwordHash,
          nombre: data.nombre,
          role: data.role
        }
      });

      // Retornar usuario sin contraseña
      return {
        id: nuevoUsuario.id,
        email: nuevoUsuario.email,
        nombre: nuevoUsuario.nombre,
        role: nuevoUsuario.role as UserRole,
        activo: nuevoUsuario.activo,
        ultimoAcceso: nuevoUsuario.ultimoAcceso || undefined,
        created_at: nuevoUsuario.created_at,
        updated_at: nuevoUsuario.updated_at
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Error al crear usuario', 500);
    }
  }

  /**
   * Buscar usuario por email
   */
  static async findByEmail(email: string): Promise<IUsuario | null> {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { email }
      });

      if (!usuario) {
        return null;
      }

      return {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        role: usuario.role as UserRole,
        activo: usuario.activo,
        ultimoAcceso: usuario.ultimoAcceso || undefined,
        created_at: usuario.created_at,
        updated_at: usuario.updated_at
      };
    } catch (error) {
      throw new AppError('Error al buscar usuario por email', 500);
    }
  }

  /**
   * Buscar usuario por ID
   */
  static async buscarPorId(id: string): Promise<IUsuario | null> {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { id }
      });

      if (!usuario) {
        return null;
      }

      return {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        role: usuario.role as UserRole,
        activo: usuario.activo,
        ultimoAcceso: usuario.ultimoAcceso || undefined,
        created_at: usuario.created_at,
        updated_at: usuario.updated_at
      };
    } catch (error) {
      throw new AppError('Error al buscar usuario', 500);
    }
  }

  /**
   * Buscar usuario por email
   */
  static async buscarPorEmail(email: string): Promise<IUsuario | null> {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { email }
      });

      if (!usuario) {
        return null;
      }

      return {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        role: usuario.role as UserRole,
        activo: usuario.activo,
        ultimoAcceso: usuario.ultimoAcceso || undefined,
        created_at: usuario.created_at,
        updated_at: usuario.updated_at
      };
    } catch (error) {
      throw new AppError('Error al buscar usuario', 500);
    }
  }

  /**
   * Login de usuario
   */
  static async login(credentials: LoginCredentials, ipAddress?: string, userAgent?: string): Promise<{
    user: IUsuario;
    tokens: TokenInfo;
  }> {
    try {
      // Buscar usuario por email
      const usuario = await prisma.usuario.findUnique({
        where: { email: credentials.email }
      });

      if (!usuario) {
        // Incrementar intentos fallidos (para prevención de ataques)
        await this.registrarIntentoFallido(credentials.email, ipAddress, userAgent);
        throw new AppError('Credenciales inválidas', 401, AuthErrorCode.INVALID_CREDENTIALS);
      }

      // Verificar si el usuario está activo
      if (!usuario.activo) {
        throw new AppError('Usuario inactivo', 401, AuthErrorCode.USER_INACTIVE);
      }

      // Verificar si el usuario está bloqueado
      if (usuario.bloqueadoHasta && usuario.bloqueadoHasta > new Date()) {
        const tiempoRestante = Math.ceil((usuario.bloqueadoHasta.getTime() - Date.now()) / (1000 * 60));
        throw new AppError(
          `Usuario bloqueado. Intente nuevamente en ${tiempoRestante} minutos`,
          401,
          AuthErrorCode.USER_BLOCKED
        );
      }

      // Verificar contraseña
      const passwordValida = await bcrypt.compare(credentials.password, usuario.password);
      if (!passwordValida) {
        // Incrementar intentos fallidos
        await this.incrementarIntentosFallidos(usuario.id);
        await this.registrarIntentoFallido(credentials.email, ipAddress, userAgent);

        // Verificar si se debe bloquear el usuario
        if (usuario.intentosFallidos + 1 >= this.MAX_LOGIN_ATTEMPTS) {
          await this.bloquearUsuario(usuario.id);
          throw new AppError(
            `Usuario bloqueado por ${this.BLOCK_DURATION_MINUTES} minutos por demasiados intentos fallidos`,
            401,
            AuthErrorCode.USER_BLOCKED
          );
        }

        throw new AppError('Credenciales inválidas', 401, AuthErrorCode.INVALID_CREDENTIALS);
      }

      // Resetear intentos fallidos y actualizar último acceso
      await this.resetearIntentosFallidos(usuario.id);
      await this.actualizarUltimoAcceso(usuario.id);

      // Generar tokens
      const tokens = await this.generarTokens(usuario);

      // Actualizar refresh token en la base de datos
      await this.actualizarRefreshToken(usuario.id, tokens.refreshToken);

      return {
        user: {
          id: usuario.id,
          email: usuario.email,
          nombre: usuario.nombre,
          role: usuario.role as UserRole,
          activo: usuario.activo,
          ultimoAcceso: usuario.ultimoAcceso || undefined,
          created_at: usuario.created_at,
          updated_at: usuario.updated_at
        },
        tokens
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Error en el login', 500);
    }
  }

  /**
   * Refresh token
   */
  static async refreshToken(refreshToken: string): Promise<TokenInfo> {
    try {
      // Verificar refresh token
      const decoded = jwt.verify(refreshToken, this.JWT_SECRET) as RefreshTokenPayload;

      // Buscar usuario
      const usuario = await prisma.usuario.findUnique({
        where: { id: decoded.id }
      });

      if (!usuario || !usuario.refreshToken || usuario.refreshToken !== refreshToken) {
        throw new AppError('Refresh token inválido', 401, AuthErrorCode.INVALID_REFRESH_TOKEN);
      }

      // Verificar si el refresh token ha expirado
      if (usuario.refreshTokenExpira && usuario.refreshTokenExpira < new Date()) {
        throw new AppError('Refresh token expirado', 401, AuthErrorCode.REFRESH_TOKEN_EXPIRED);
      }

      // Generar nuevos tokens
      const newTokens = await this.generarTokens(usuario);

      // Actualizar refresh token en la base de datos
      await this.actualizarRefreshToken(usuario.id, newTokens.refreshToken);

      return newTokens;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AppError('Refresh token inválido', 401, AuthErrorCode.INVALID_REFRESH_TOKEN);
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError('Refresh token expirado', 401, AuthErrorCode.REFRESH_TOKEN_EXPIRED);
      }
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Error al refresh token', 500);
    }
  }

  /**
   * Logout
   */
  static async logout(userId: string): Promise<void> {
    try {
      await prisma.usuario.update({
        where: { id: userId },
        data: {
          refreshToken: null,
          refreshTokenExpira: null
        }
      });
    } catch (error) {
      throw new AppError('Error al hacer logout', 500);
    }
  }

  /**
   * Cambiar contraseña
   */
  static async cambiarPassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { id: userId }
      });

      if (!usuario) {
        throw new AppError('Usuario no encontrado', 404, AuthErrorCode.USER_NOT_FOUND);
      }

      // Verificar contraseña actual
      const passwordValida = await bcrypt.compare(currentPassword, usuario.password);
      if (!passwordValida) {
        throw new AppError('Contraseña actual inválida', 400, AuthErrorCode.INVALID_CREDENTIALS);
      }

      // Hash de la nueva contraseña
      const newPasswordHash = await bcrypt.hash(newPassword, this.BCRYPT_ROUNDS);

      // Actualizar contraseña
      await prisma.usuario.update({
        where: { id: userId },
        data: {
          password: newPasswordHash
        }
      });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Error al cambiar contraseña', 500);
    }
  }

  /**
   * Generar tokens JWT
   */
  private static async generarTokens(usuario: any): Promise<TokenInfo> {
    const payload: AuthPayload = {
      id: usuario.id,
      email: usuario.email,
      role: usuario.role as UserRole
    };

    const accessToken = jwt.sign(payload, this.JWT_SECRET, {
      expiresIn: this.JWT_EXPIRES_IN
    } as any);

    const refreshTokenPayload: RefreshTokenPayload = {
      id: usuario.id,
      tokenId: Math.random().toString(36).substring(2, 15)
    };

    const refreshToken = jwt.sign(refreshTokenPayload, this.JWT_SECRET, {
      expiresIn: this.REFRESH_TOKEN_EXPIRES_IN
    } as any);

    return {
      accessToken,
      refreshToken,
      expiresIn: parseInt(this.JWT_EXPIRES_IN) * 60 * 1000, // Convertir a milisegundos
      tokenType: 'Bearer'
    };
  }

  /**
   * Actualizar refresh token en la base de datos
   */
  private static async actualizarRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const refreshTokenExpira = new Date();
    refreshTokenExpira.setDate(refreshTokenExpira.getDate() + 7); // 7 días

    await prisma.usuario.update({
      where: { id: userId },
      data: {
        refreshToken,
        refreshTokenExpira
      }
    });
  }

  /**
   * Actualizar último acceso
   */
  private static async actualizarUltimoAcceso(userId: string): Promise<void> {
    await prisma.usuario.update({
      where: { id: userId },
      data: {
        ultimoAcceso: new Date()
      }
    });
  }

  /**
   * Incrementar intentos fallidos
   */
  private static async incrementarIntentosFallidos(userId: string): Promise<void> {
    await prisma.usuario.update({
      where: { id: userId },
      data: {
        intentosFallidos: {
          increment: 1
        }
      }
    });
  }

  /**
   * Resetear intentos fallidos
   */
  private static async resetearIntentosFallidos(userId: string): Promise<void> {
    await prisma.usuario.update({
      where: { id: userId },
      data: {
        intentosFallidos: 0,
        bloqueadoHasta: null
      }
    });
  }

  /**
   * Bloquear usuario
   */
  private static async bloquearUsuario(userId: string): Promise<void> {
    const bloqueadoHasta = new Date();
    bloqueadoHasta.setMinutes(bloqueadoHasta.getMinutes() + this.BLOCK_DURATION_MINUTES);

    await prisma.usuario.update({
      where: { id: userId },
      data: {
        bloqueadoHasta
      }
    });
  }

  /**
   * Registrar intento fallido (para auditoría)
   */
  private static async registrarIntentoFallido(email: string, ipAddress?: string, userAgent?: string): Promise<void> {
    // Aquí podrías implementar un sistema de logs de auditoría
    // Por ahora solo registramos en consola para desarrollo
    console.log(`Intento fallido de login - Email: ${email}, IP: ${ipAddress}, UserAgent: ${userAgent}`);
  }

  /**
   * Generar token de recuperación de contraseña
   */
  static async generateResetToken(userId: string): Promise<string> {
    try {
      const resetToken = jwt.sign(
        { userId, type: 'password_reset' },
        this.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Almacenar el token en el usuario (en una implementación real, deberías tener un campo para esto)
      // Por ahora, solo retornamos el token
      return resetToken;
    } catch (error) {
      throw new AppError('Error al generar token de recuperación', 500);
    }
  }

  /**
   * Restablecer contraseña usando token
   */
  static async resetPassword(token: string, newPassword: string): Promise<boolean> {
    try {
      const decoded = jwt.verify(token, this.JWT_SECRET) as any;

      // Verificar que es un token de recuperación de contraseña
      if (decoded.type !== 'password_reset') {
        throw new AppError('Token inválido', 400);
      }

      // Verificar que el usuario existe y está activo
      const usuario = await this.buscarPorId(decoded.userId);
      if (!usuario || !usuario.activo) {
        throw new AppError('Usuario no encontrado o inactivo', 400);
      }

      // Hash de la nueva contraseña
      const passwordHash = await bcrypt.hash(newPassword, this.BCRYPT_ROUNDS);

      // Actualizar contraseña
      await prisma.usuario.update({
        where: { id: decoded.userId },
        data: {
          password: passwordHash
        }
      });

      return true;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AppError('Token inválido', 400);
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError('Token expirado', 400);
      }
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Error al restablecer contraseña', 500);
    }
  }

  /**
   * Verificar token
   */
  static async verificarToken(token: string): Promise<AuthPayload> {
    try {
      const decoded = jwt.verify(token, this.JWT_SECRET) as AuthPayload;

      // Verificar que el usuario existe y está activo
      const usuario = await this.buscarPorId(decoded.id);
      if (!usuario || !usuario.activo) {
        throw new AppError('Token inválido', 401, AuthErrorCode.INVALID_TOKEN);
      }

      return decoded;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AppError('Token inválido', 401, AuthErrorCode.INVALID_TOKEN);
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError('Token expirado', 401, AuthErrorCode.TOKEN_EXPIRED);
      }
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Error al verificar token', 500);
    }
  }
}