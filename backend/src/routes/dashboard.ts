import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Middleware para verificar autenticación
const authenticate = (req: any, res: Response, next: Function) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ success: false, error: 'Token no proporcionado' });
  }

  try {
    // Verificar el token (implementación básica)
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'nomina-agentesia-cloud-production-jwt-secret-key-2025');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Token inválido' });
  }
};

// Obtener estadísticas del dashboard
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // Obtener conteo de empleados
    const totalEmpleados = await prisma.empleado.count();
    const empleadosActivos = await prisma.empleado.count({
      where: { activo: true }
    });

    // Obtener períodos de nómina pendientes
    const nominasPendientes = await prisma.periodoNomina.count({
      where: {
        OR: [
          { estado: 'BORRADOR' },
          { estado: 'PENDIENTE' }
        ]
      }
    });

    // Obtener liquidaciones procesadas (este mes)
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const nominasProcesadas = await prisma.liquidacionNomina.count({
      where: {
        created_at: {
          gte: startOfMonth
        },
        estado: 'PROCESADO'
      }
    });

    // Obtener total de nómina del mes actual
    const nominasDelMes = await prisma.liquidacionNomina.aggregate({
      where: {
        created_at: {
          gte: startOfMonth
        }
      },
      _sum: {
        netoAPagar: true
      }
    });

    // Obtener última liquidación
    const ultimaLiquidacion = await prisma.liquidacionNomina.findFirst({
      orderBy: { created_at: 'desc' },
      select: { created_at: true }
    });

    // Calcular tendencia de empleados (comparación con mes anterior)
    const startOfLastMonth = new Date();
    startOfLastMonth.setMonth(startOfLastMonth.getMonth() - 1);
    startOfLastMonth.setDate(1);
    startOfLastMonth.setHours(0, 0, 0, 0);

    const empleadosMesAnterior = await prisma.empleado.count({
      where: {
        created_at: {
          lt: startOfMonth
        }
      }
    });

    const crecimientoEmpleados = totalEmpleados > 0 && empleadosMesAnterior > 0
      ? Math.round(((totalEmpleados - empleadosMesAnterior) / empleadosMesAnterior) * 100)
      : 0;

    res.json({
      success: true,
      data: {
        totalEmpleados,
        empleadosActivos,
        nominasPendientes,
        nominasProcesadas,
        totalNomina: nominasDelMes._sum.netoAPagar || 0,
        ultimoProceso: ultimaLiquidacion?.created_at,
        crecimientoEmpleados: crecimientoEmpleados > 0 ? crecimientoEmpleados : 0
      }
    });
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas del dashboard'
    });
  }
};

// Obtener actividad reciente
export const getRecentActivity = async (req: Request, res: Response) => {
  try {
    // Obtener últimas liquidaciones con detalles
    const nominasRecientes = await prisma.liquidacionNomina.findMany({
      take: 5,
      orderBy: { created_at: 'desc' },
      include: {
        empleado: {
          select: { nombres: true, apellidos: true }
        },
        periodo: {
          select: { tipo: true, fechaInicio: true, fechaFin: true }
        }
      }
    });

    // Obtener empleados registrados recientemente
    const empleadosRecientes = await prisma.empleado.findMany({
      take: 5,
      orderBy: { created_at: 'desc' }
    });

    // Obtener períodos creados recientemente
    const periodosRecientes = await prisma.periodoNomina.findMany({
      take: 3,
      orderBy: { created_at: 'desc' }
    });

    // Formatear actividad
    const actividad = [
      ...nominasRecientes.map(nomina => ({
        id: `nomina-${nomina.id}`,
        tipo: 'nomina',
        titulo: 'Nómina procesada',
        descripcion: `${nomina.empleado.nombres} ${nomina.empleado.apellidos} - $${new Intl.NumberFormat('es-CO').format(Number(nomina.netoAPagar))}`,
        subdescripcion: `${nomina.periodo.tipo} • ${nomina.estado}`,
        fecha: nomina.created_at,
        estado: nomina.estado === 'PROCESADO' ? 'success' : nomina.estado === 'PAGADO' ? 'info' : 'warning',
        cantidad: nomina.empleadoId ? 1 : 0
      })),
      ...empleadosRecientes.map(empleado => ({
        id: `empleado-${empleado.id}`,
        tipo: 'empleado',
        titulo: 'Nuevo empleado registrado',
        descripcion: `${empleado.nombres} ${empleado.apellidos}`,
        subdescripcion: empleado.cargo || 'Sin cargo asignado',
        fecha: empleado.created_at,
        estado: 'info',
        cantidad: 1
      })),
      ...periodosRecientes.map(periodo => ({
        id: `periodo-${periodo.id}`,
        tipo: 'periodo',
        titulo: 'Nuevo período de nómina',
        descripcion: `${periodo.tipo} - ${periodo.ano}`,
        subdescripcion: `${periodo.estado}`,
        fecha: periodo.created_at,
        estado: periodo.estado === 'CERRADO' ? 'success' : 'warning',
        cantidad: 0
      }))
    ].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
     .slice(0, 10);

    res.json({
      success: true,
      data: actividad
    });
  } catch (error) {
    console.error('Error getting recent activity:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener actividad reciente'
    });
  }
};

// Obtener estado del sistema
export const getSystemStatus = async (req: Request, res: Response) => {
  try {
    // Verificar estado de la base de datos
    const dbStatus = await prisma.$queryRaw`SELECT 1 as status`;
    const dbWorking = Array.isArray(dbStatus) && dbStatus.length > 0;

    // Obtener estadísticas de procesamiento
    const procesandoNominas = await prisma.liquidacionNomina.count({
      where: {
        estado: 'PROCESANDO'
      }
    });

    // Obtener configuración legal para verificar agentes IA
    const configLegal = await prisma.configuracionLegal.findFirst({
      orderBy: { ano: 'desc' }
    });

    res.json({
      success: true,
      data: {
        database: {
          status: dbWorking ? 'Operativo' : 'Error',
          color: dbWorking ? 'emerald' : 'red'
        },
        aiAgents: {
          status: configLegal ? 'Activos' : 'Inactivos',
          color: configLegal ? 'emerald' : 'red'
        },
        processing: {
          status: procesandoNominas > 0 ? 'Ocupado' : 'Disponible',
          color: procesandoNominas > 0 ? 'amber' : 'emerald'
        },
        security: {
          status: 'Protegido',
          color: 'emerald'
        },
        lastCheck: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error getting system status:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estado del sistema'
    });
  }
};