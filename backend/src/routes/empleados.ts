import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { MotorNomina } from '../MotorNomina'

const prisma = new PrismaClient()

export class EmpleadosController {
  private motor: MotorNomina

  constructor() {
    this.motor = new MotorNomina({
      usarFormulasPersonalizadas: true,
      validarLimitesLegales: true,
      calcularPrestacionesAutomaticamente: true,
      aplicarRedondeos: true,
      precision: 2,
      modoDebug: false,
    })
  }

  /**
   * Obtener todos los empleados
   */
  async obtenerEmpleados(req: Request, res: Response): Promise<void> {
    try {
      const empleados = await prisma.empleado.findMany({
        orderBy: { created_at: 'desc' }
      })

      res.json({
        success: true,
        data: empleados,
        total: empleados.length
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al obtener empleados',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Obtener un empleado por ID
   */
  async obtenerEmpleadoPorId(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const empleado = await prisma.empleado.findUnique({
        where: { id }
      })

      if (!empleado) {
        res.status(404).json({
          success: false,
          error: 'Empleado no encontrado'
        })
        return
      }

      res.json({
        success: true,
        data: empleado
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al obtener empleado',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Crear nuevo empleado
   */
  async crearEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const empleadoData = req.body

      // Validar que no exista un empleado con la misma identificación
      const empleadoExistente = await prisma.empleado.findFirst({
        where: {
          identificacion: empleadoData.identificacion,
          tipoIdentificacion: empleadoData.tipoIdentificacion
        }
      })

      if (empleadoExistente) {
        res.status(400).json({
          success: false,
          error: 'Ya existe un empleado con esta identificación'
        })
        return
      }

      const nuevoEmpleado = await prisma.empleado.create({
        data: {
          ...empleadoData,
          fechaNacimiento: new Date(empleadoData.fechaNacimiento),
          fechaIngreso: new Date(empleadoData.fechaIngreso)
        }
      })

      res.status(201).json({
        success: true,
        data: nuevoEmpleado,
        message: 'Empleado creado exitosamente'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al crear empleado',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Actualizar empleado
   */
  async actualizarEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params
      const empleadoData = req.body

      // Verificar si el empleado existe
      const empleadoExistente = await prisma.empleado.findUnique({
        where: { id }
      })

      if (!empleadoExistente) {
        res.status(404).json({
          success: false,
          error: 'Empleado no encontrado'
        })
        return
      }

      // Si se está cambiando la identificación, verificar que no exista otro
      if (empleadoData.identificacion && empleadoData.tipoIdentificacion) {
        const duplicado = await prisma.empleado.findFirst({
          where: {
            AND: [
              { identificacion: empleadoData.identificacion },
              { tipoIdentificacion: empleadoData.tipoIdentificacion },
              { id: { not: id } }
            ]
          }
        })

        if (duplicado) {
          res.status(400).json({
            success: false,
            error: 'Ya existe un empleado con esta identificación'
          })
          return
        }
      }

      const empleadoActualizado = await prisma.empleado.update({
        where: { id },
        data: {
          ...empleadoData,
          ...(empleadoData.fechaNacimiento && { fechaNacimiento: new Date(empleadoData.fechaNacimiento) }),
          ...(empleadoData.fechaIngreso && { fechaIngreso: new Date(empleadoData.fechaIngreso) })
        }
      })

      res.json({
        success: true,
        data: empleadoActualizado,
        message: 'Empleado actualizado exitosamente'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al actualizar empleado',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Eliminar empleado (lógica - cambiar estado a inactivo)
   */
  async eliminarEmpleado(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params

      const empleado = await prisma.empleado.findUnique({
        where: { id }
      })

      if (!empleado) {
        res.status(404).json({
          success: false,
          error: 'Empleado no encontrado'
        })
        return
      }

      // En lugar de eliminar, marcar como inactivo
      await prisma.empleado.update({
        where: { id },
        data: { activo: false }
      })

      res.json({
        success: true,
        message: 'Empleado desactivado exitosamente'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al desactivar empleado',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Obtener estadísticas de empleados
   */
  async obtenerEstadisticas(req: Request, res: Response): Promise<void> {
    try {
      const [
        totalEmpleados,
        empleadosActivos,
        totalSalarios,
        empleadosPorCentroCosto,
        empleadosPorCargo
      ] = await Promise.all([
        prisma.empleado.count(),
        prisma.empleado.count({ where: { activo: true } }),
        prisma.empleado.aggregate({
          where: { activo: true },
          _sum: { salarioBase: true }
        }),
        prisma.empleado.groupBy({
          by: ['centroCosto'],
          where: { activo: true },
          _count: { centroCosto: true }
        }),
        prisma.empleado.groupBy({
          by: ['cargo'],
          where: { activo: true },
          _count: { cargo: true }
        })
      ])

      const masaSalarial = totalSalarios._sum.salarioBase ? Number(totalSalarios._sum.salarioBase) : 0;

      res.json({
        success: true,
        data: {
          total: totalEmpleados,
          activos: empleadosActivos,
          inactivos: totalEmpleados - empleadosActivos,
          masaSalarial,
          promedioSalario: empleadosActivos > 0 ? masaSalarial / empleadosActivos : 0,
          porCentroCosto: empleadosPorCentroCosto.reduce((acc, item) => {
            acc[item.centroCosto] = item._count.centroCosto
            return acc
          }, {} as Record<string, number>),
          porCargo: empleadosPorCargo.reduce((acc, item) => {
            acc[item.cargo] = item._count.cargo
            return acc
          }, {} as Record<string, number>)
        }
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al obtener estadísticas',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }
}
