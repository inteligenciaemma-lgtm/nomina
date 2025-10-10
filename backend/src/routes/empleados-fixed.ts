import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class EmpleadosController {
  async obtenerEmpleados(req: Request, res: Response): Promise<void> {
    try {
      const limitParamRaw = req.query.limit;
      let take: number | undefined;

      if (typeof limitParamRaw === 'string') {
        const parsed = Number.parseInt(limitParamRaw, 10);
        if (!Number.isNaN(parsed) && parsed > 0) {
          take = parsed;
        }
      } else if (Array.isArray(limitParamRaw) && typeof limitParamRaw[0] === 'string') {
        const parsed = Number.parseInt(limitParamRaw[0], 10);
        if (!Number.isNaN(parsed) && parsed > 0) {
          take = parsed;
        }
      }

      const empleados = await prisma.empleado.findMany({
        orderBy: { apellidos: 'asc' },
        ...(typeof take === 'number' ? { take } : {})
      });

      res.json({
        success: true,
        data: empleados,
        total: empleados.length
      });
    } catch (error) {
      console.error('Error fetching empleados:', error);
      res.status(500).json({
        success: false,
        error: 'Error al obtener empleados'
      });
    }
  }

  async obtenerEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const empleado = await prisma.empleado.findUnique({
        where: { id }
      });

      if (!empleado) {
        res.status(404).json({
          success: false,
          error: 'Empleado no encontrado'
        });
        return;
      }

      res.json({
        success: true,
        data: empleado
      });
    } catch (error) {
      console.error('Error fetching empleado:', error);
      res.status(500).json({
        success: false,
        error: 'Error al obtener empleado'
      });
    }
  }

  async crearEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const empleado = await prisma.empleado.create({
        data: req.body
      });

      res.status(201).json({
        success: true,
        data: empleado
      });
    } catch (error) {
      console.error('Error creating empleado:', error);
      res.status(500).json({
        success: false,
        error: 'Error al crear empleado'
      });
    }
  }

  async actualizarEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const empleado = await prisma.empleado.update({
        where: { id },
        data: req.body
      });

      res.json({
        success: true,
        data: empleado
      });
    } catch (error) {
      console.error('Error updating empleado:', error);
      res.status(500).json({
        success: false,
        error: 'Error al actualizar empleado'
      });
    }
  }

  async eliminarEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await prisma.empleado.delete({
        where: { id }
      });

      res.json({
        success: true,
        message: 'Empleado eliminado correctamente'
      });
    } catch (error) {
      console.error('Error deleting empleado:', error);
      res.status(500).json({
        success: false,
        error: 'Error al eliminar empleado'
      });
    }
  }

  async obtenerEstadisticas(req: Request, res: Response): Promise<void> {
    try {
      const total = await prisma.empleado.count();
      const activos = await prisma.empleado.count({
        where: { activo: true }
      });

      res.json({
        success: true,
        data: { total, activos }
      });
    } catch (error) {
      console.error('Error fetching estadisticas:', error);
      res.status(500).json({
        success: false,
        error: 'Error al obtener estadísticas'
      });
    }
  }
}
