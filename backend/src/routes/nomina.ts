import { Request, Response } from 'express'
import { MotorNomina } from '../MotorNomina'
import { PrismaClient } from '@prisma/client'
import { Empleado, PeriodoNomina, ConfiguracionLegal } from '../types/nomina.types'

const prisma = new PrismaClient()

// Obtener configuración legal de la base de datos
async function getConfiguracionLegal(): Promise<ConfiguracionLegal> {
  const config = await prisma.configuracionLegal.findFirst({
    where: { vigente: true },
    orderBy: { ano: 'desc' }
  })

  if (!config) {
    // Valores por defecto si no hay configuración
    return {
      SMLV_2024: 1300000,
      SMLV_2025: 1461500,
      AUXILIO_TRANSPORTE_2024: 162000,
      AUXILIO_TRANSPORTE_2025: 200000,
      UVT_2024_2025: 47065
    }
  }

  return {
    SMLV_2024: config.smlv.toNumber(),
    SMLV_2025: config.smlv.toNumber(),
    AUXILIO_TRANSPORTE_2024: config.auxilioTransporte.toNumber(),
    AUXILIO_TRANSPORTE_2025: config.auxilioTransporte.toNumber(),
    UVT_2024_2025: config.uvt.toNumber()
  }
}

// Datos de ejemplo para períodos de nómina
const periodosEjemplo: PeriodoNomina[] = [
  {
    id: '2024-01',
    año: 2024,
    mes: 1,
    tipo: 'MENSUAL',
    fechaInicio: new Date('2024-01-01'),
    fechaFin: new Date('2024-01-31'),
    fechaPago: new Date('2024-01-31'),
    estado: 'PROCESADA',
    totalDevengado: 0,
    totalDeducciones: 0,
    totalNeto: 0,
    procesadoPor: 'system',
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    id: '2024-02',
    año: 2024,
    mes: 2,
    tipo: 'MENSUAL',
    fechaInicio: new Date('2024-02-01'),
    fechaFin: new Date('2024-02-29'),
    fechaPago: new Date('2024-02-29'),
    estado: 'BORRADOR',
    totalDevengado: 0,
    totalDeducciones: 0,
    totalNeto: 0,
    procesadoPor: 'system',
    created_at: new Date(),
    updated_at: new Date()
  }
]

// Datos de ejemplo para empleados
const empleadosEjemplo: Empleado[] = [
  {
    id: '1',
    identificacion: '123456789',
    tipoIdentificacion: 'CC',
    nombres: 'Juan',
    apellidos: 'Pérez',
    fechaNacimiento: new Date('1990-01-01'),
    fechaIngreso: new Date('2022-01-01'),
    cargo: 'Desarrollador Senior',
    salarioBase: 3000000,
    tipoContrato: 'INDEFINIDO',
    centroCosto: 'TI',
    eps: 'EPS1',
    afp: 'AFP1',
    ccf: 'CCF1',
    nivelRiesgoARL: 2,
    activo: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    id: '2',
    identificacion: '987654321',
    tipoIdentificacion: 'CC',
    nombres: 'María',
    apellidos: 'García',
    fechaNacimiento: new Date('1988-05-15'),
    fechaIngreso: new Date('2021-03-15'),
    cargo: 'Diseñadora UX/UI',
    salarioBase: 2800000,
    tipoContrato: 'INDEFINIDO',
    centroCosto: 'Diseño',
    eps: 'EPS2',
    afp: 'AFP2',
    ccf: 'CCF2',
    nivelRiesgoARL: 1,
    activo: true,
    created_at: new Date(),
    updated_at: new Date()
  }
]

export class NominaController {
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
   * Obtener todos los períodos de nómina
   */
  async obtenerPeriodos(req: Request, res: Response): Promise<void> {
    try {
      const periodos = await prisma.periodoNomina.findMany({
        orderBy: { created_at: 'desc' }
      })

      res.json({
        success: true,
        data: periodos,
        total: periodos.length
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al obtener períodos',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Calcular nómina para un empleado
   */
  async calcularNomina(req: Request, res: Response): Promise<void> {
    try {
      const { empleadoId, periodoId } = req.body

      if (!empleadoId || !periodoId) {
        res.status(400).json({
          success: false,
          error: 'Se requieren empleadoId y periodoId'
        })
        return
      }

      // Buscar empleado y período en la base de datos
      const empleado = await prisma.empleado.findUnique({
        where: { id: empleadoId }
      })

      const periodo = await prisma.periodoNomina.findUnique({
        where: { id: periodoId }
      })

      if (!empleado) {
        res.status(404).json({
          success: false,
          error: 'Empleado no encontrado'
        })
        return
      }

      if (!periodo) {
        res.status(404).json({
          success: false,
          error: 'Período no encontrado'
        })
        return
      }

      // Obtener configuración legal
      const configLegal = await getConfiguracionLegal()

      // Calcular nómina usando el motor
      const resultado = await this.motor.calcularNominaCompleta(
        empleado as any,
        periodo as any,
        configLegal
      ) as any

      // Guardar liquidación en la base de datos
      const liquidacionGuardada = await prisma.liquidacionNomina.create({
        data: {
          empleadoId,
          periodoId,
          salarioBase: empleado.salarioBase,
          diasTrabajados: 30,
          totalDevengado: resultado.liquidacion.totalDevengado || 0,
          totalDeducciones: resultado.liquidacion.totalDeducciones || 0,
          netoAPagar: resultado.liquidacion.netoAPagar || 0,
          costoTotal: resultado.liquidacion.costoTotal || 0,
          estado: 'PROCESADO'
        }
      })

      res.json({
        success: true,
        data: {
          liquidacion: liquidacionGuardada,
          resumen: resultado.resumen,
          logs: resultado.logs,
          tiempoTotal: resultado.tiempoTotal
        },
        message: 'Nómina calculada exitosamente'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al calcular nómina',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Calcular nómina para múltiples empleados (lote)
   */
  async calcularNominaLote(req: Request, res: Response): Promise<void> {
    try {
      const { periodoId } = req.body

      if (!periodoId) {
        res.status(400).json({
          success: false,
          error: 'Se requiere periodoId'
        })
        return
      }

      const periodo = await prisma.periodoNomina.findUnique({
        where: { id: periodoId }
      })

      if (!periodo) {
        res.status(404).json({
          success: false,
          error: 'Período no encontrado'
        })
        return
      }

      // Obtener todos los empleados activos
      const empleadosActivos = await prisma.empleado.findMany({
        where: { activo: true }
      })

      const configLegal = await getConfiguracionLegal()

      // Calcular nómina para todos los empleados activos
      const resultado = await this.motor.calcularNominaLote(
        empleadosActivos as any,
        periodo as any,
        configLegal
      ) as any

      // Guardar liquidaciones en la base de datos
      const liquidacionesGuardadas = await Promise.all(
        resultado.liquidaciones.map(async (liq: any) => {
          return prisma.liquidacionNomina.create({
            data: {
              empleadoId: liq.empleadoId,
              periodoId,
              salarioBase: liq.salarioBase,
              diasTrabajados: 30,
              totalDevengado: liq.totalDevengado || 0,
              totalDeducciones: liq.totalDeducciones || 0,
              netoAPagar: liq.netoAPagar || 0,
              costoTotal: liq.costoTotal || 0,
              estado: 'PROCESADO'
            }
          })
        })
      )

      res.json({
        success: true,
        data: {
          liquidaciones: liquidacionesGuardadas,
          resumenGeneral: resultado.resumenGeneral,
          errores: resultado.errores
        },
        message: 'Nómina por lote calculada exitosamente'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al calcular nómina por lote',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }

  /**
   * Obtener liquidaciones de nómina
   */
  async obtenerLiquidaciones(req: Request, res: Response): Promise<void> {
    try {
      const { empleadoId, periodoId } = req.query

      // Construir filtro where
      const where: any = {}

      if (empleadoId) {
        where.empleadoId = empleadoId as string
      }

      if (periodoId) {
        where.periodoId = periodoId as string
      }

      const liquidaciones = await prisma.liquidacionNomina.findMany({
        where: Object.keys(where).length > 0 ? where : undefined,
        include: {
          empleado: true,
          periodo: true
        },
        orderBy: { created_at: 'desc' }
      })

      res.json({
        success: true,
        data: liquidaciones,
        total: liquidaciones.length
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Error al obtener liquidaciones',
        details: error instanceof Error ? error.message : 'Error desconocido'
      })
    }
  }
}
