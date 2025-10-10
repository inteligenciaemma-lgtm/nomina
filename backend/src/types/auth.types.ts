/**
 * TIPOS PARA EL SISTEMA DE AUTENTICACIÓN
 * Definición de interfaces y enums para autenticación JWT y RBAC
 */

import { Request } from 'express';

export enum UserRole {
  ADMIN = 'ADMIN',
  CONTADOR = 'CONTADOR',
  RH = 'RH',
  EMPLEADO = 'EMPLEADO'
}

export enum AuthErrorCode {
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  USER_INACTIVE = 'USER_INACTIVE',
  USER_BLOCKED = 'USER_BLOCKED',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_REFRESH_TOKEN = 'INVALID_REFRESH_TOKEN',
  REFRESH_TOKEN_EXPIRED = 'REFRESH_TOKEN_EXPIRED',
  INSUFFICIENT_PERMISSIONS = 'INSUFFICIENT_PERMISSIONS',
  PASSWORD_NOT_SET = 'PASSWORD_NOT_SET',
  TOO_MANY_ATTEMPTS = 'TOO_MANY_ATTEMPTS'
}

export interface IUsuario {
  id: string;
  email: string;
  nombre: string;
  role: UserRole;
  activo: boolean;
  ultimoAcceso?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  nombre: string;
  role: UserRole;
}

export interface AuthPayload {
  id: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  id: string;
  tokenId: string;
  iat?: number;
  exp?: number;
}

export interface AuthResponse {
  success: boolean;
  data?: {
    user: IUsuario;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
  error?: {
    code: AuthErrorCode;
    message: string;
    statusCode: number;
  };
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export interface TokenInfo {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface SecurityConfig {
  bcryptRounds: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  refreshTokenExpiresIn: string;
  maxLoginAttempts: number;
  blockDurationMinutes: number;
}

export interface LoginAttempt {
  email: string;
  timestamp: Date;
  ipAddress: string;
  userAgent: string;
  success: boolean;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetData {
  token: string;
  newPassword: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface UserProfile {
  id: string;
  email: string;
  nombre: string;
  role: UserRole;
  ultimoAcceso?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface RolePermissions {
  [key: string]: string[];
}

export const ROLE_PERMISSIONS: RolePermissions = {
  [UserRole.ADMIN]: [
    'users:read',
    'users:write',
    'users:delete',
    'empleados:read',
    'empleados:write',
    'empleados:delete',
    'nomina:read',
    'nomina:write',
    'nomina:delete',
    'config:read',
    'config:write',
    'reports:read',
    'reports:write',
    'system:admin'
  ],
  [UserRole.CONTADOR]: [
    'empleados:read',
    'nomina:read',
    'nomina:write',
    'reports:read',
    'reports:write'
  ],
  [UserRole.RH]: [
    'empleados:read',
    'empleados:write',
    'nomina:read',
    'reports:read'
  ],
  [UserRole.EMPLEADO]: [
    'empleados:read:own',
    'nomina:read:own',
    'reports:read:own'
  ]
};

export interface SecurityHeaders {
  'X-Content-Type-Options': 'nosniff';
  'X-Frame-Options': 'DENY';
  'X-XSS-Protection': '1; mode=block';
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains';
  'Content-Security-Policy': string;
}