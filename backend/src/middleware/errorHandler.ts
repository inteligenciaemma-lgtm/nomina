/**
 * MIDDLEWARE DE MANEJO DE ERRORES
 * Sistema centralizado para manejo de errores HTTP
 */

import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export class AppError extends Error implements ApiError {
  statusCode: number;
  isOperational: boolean;
  timestamp: string;
  code?: string;

  constructor(message: string, statusCode: number = 500, code?: string) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
    this.timestamp = new Date().toISOString();
    this.code = code;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  error: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Error interno del servidor';
  let details: any = null;

  // Manejar errores específicos de Prisma (cuando se genere el cliente)
  if ((error as any).name === 'PrismaClientKnownRequestError') {
    const prismaError = error as any;
    switch (prismaError.code) {
      case 'P2002':
        statusCode = 400;
        message = 'Ya existe un registro con esos datos únicos';
        details = { field: prismaError.meta?.target };
        break;
      case 'P2025':
        statusCode = 404;
        message = 'Registro no encontrado';
        break;
      case 'P2003':
        statusCode = 400;
        message = 'Violación de restricción de clave foránea';
        break;
      case 'P2014':
        statusCode = 400;
        message = 'Los datos proporcionados no son válidos para la operación';
        break;
      default:
        statusCode = 500;
        message = 'Error en la base de datos';
    }
  }

  // Manejar errores de validación de Prisma
  if ((error as any).name === 'PrismaClientValidationError') {
    statusCode = 400;
    message = 'Datos de entrada inválidos';
  }

  // Manejar errores de conexión a la base de datos
  if ((error as any).name === 'PrismaClientInitializationError') {
    statusCode = 503;
    message = 'Error de conexión con la base de datos';
  }

  // Log del error para monitoreo
  console.error('🚨 Error capturado:', {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    statusCode,
    message,
    stack: error.stack,
    user: req.headers['x-user-id'] || 'anonymous',
    ip: req.ip
  });

  // Respuesta de error estructurada
  const errorResponse = {
    success: false,
    error: {
      message,
      statusCode,
      timestamp: new Date().toISOString(),
      path: req.url,
      method: req.method
    }
  };

  // Incluir detalles adicionales en desarrollo
  if (process.env.NODE_ENV === 'development') {
    (errorResponse.error as any).stack = error.stack;
    (errorResponse.error as any).details = details;
  }

  res.status(statusCode).json(errorResponse);
};

// Middleware para capturar errores async
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};