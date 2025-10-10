import { AgenteSalarioBase } from './agents/AgenteSalarioBase';
import { AgenteHorasExtras } from './agents/AgenteHorasExtras';
import { AgenteComisiones } from './agents/AgenteComisiones';
import { AgentePrestaciones } from './agents/AgentePrestaciones';
import { AgenteSeguridadSocial } from './agents/AgenteSeguridadSocial';
import { AgenteRetenciones } from './agents/AgenteRetenciones';
import {
  Empleado,
  PeriodoNomina,
  LiquidacionNomina,
  ConfiguracionLegal,
  ConfiguracionMotor,
  RegistroHorasExtras,
  RegistroComision,
  LogCalculoNomina,
  RespuestaAgente
} from './types/nomina.types';

/**
 * Motor central de nómina que orquesta todos los agentes de IA especializados
 *
 * Responsabilidades:
 * - Coordinar el flujo completo de cálculo de nómina
 * - Integrar todos los agentes especializados
 * - Validar consistencia de datos entre cálculos
 * - Generar liquidación completa con todos los conceptos
 * - Proporcionar auditoría y trazabilidad completa
 *
 * @class MotorNomina
 * @version 1.0.0
 */
export class MotorNomina {
  private agentes: {
    salarioBase: AgenteSalarioBase;
    horasExtras: AgenteHorasExtras;
    comisiones: AgenteComisiones;
    prestaciones: AgentePrestaciones;
    seguridadSocial: AgenteSeguridadSocial;
    retenciones: AgenteRetenciones;
  };

  private configuracion: ConfiguracionMotor;
  private logsCalculo: LogCalculoNomina[] = [];

  constructor(configuracion?: Partial<ConfiguracionMotor>) {
    this.configuracion = {
      usarFormulasPersonalizadas: configuracion?.usarFormulasPersonalizadas ?? true,
      validarLimitesLegales: configuracion?.validarLimitesLegales ?? true,
      calcularPrestacionesAutomaticamente: configuracion?.calcularPrestacionesAutomaticamente ?? true,
      aplicarRedondeos: configuracion?.aplicarRedondeos ?? true,
      precision: configuracion?.precision ?? 2,
      modoDebug: configuracion?.modoDebug ?? false,
    };

    // Inicializar todos los agentes especializados
    this.agentes = {
      salarioBase: new AgenteSalarioBase(),
      horasExtras: new AgenteHorasExtras(),
      comisiones: new AgenteComisiones(),
      prestaciones: new AgentePrestaciones(),
      seguridadSocial: new AgenteSeguridadSocial(),
      retenciones: new AgenteRetenciones(),
    };
  }

  /**
   * Calcula la nómina completa para un empleado en un período específico
   *
   * @param empleado Empleado para calcular nómina
   * @param periodo Período de nómina
   * @param configuracionLegal Configuración legal vigente
   * @param datosAdicionales Datos adicionales para el cálculo
   * @returns Liquidación completa de nómina
   */
  public async calcularNominaCompleta(
    empleado: Empleado,
    periodo: PeriodoNomina,
    configuracionLegal: ConfiguracionLegal,
    datosAdicionales?: {
      horasExtras?: RegistroHorasExtras[];
      comisiones?: RegistroComision[];
      diasVacaciones?: number;
      diasIncapacidad?: number;
      diasLicencia?: number;
      rentasExentas?: number;
      deducciones?: {
        dependientes?: number;
        pagosSalud?: number;
        interesesVivienda?: number;
        otros?: number;
      };
    }
  ): Promise<{
    liquidacion: LiquidacionNomina;
    logs: LogCalculoNomina[];
    tiempoTotal: number;
    resumen: {
      totalDevengado: number;
      totalDeducciones: number;
      totalAportes: number;
      netoAPagar: number;
      costoTotalEmpresa: number;
    };
  }> {
    const inicioCalculo = Date.now();

    try {
      // Validar datos iniciales
      this.validarDatosIniciales(empleado, periodo, configuracionLegal);

      if (this.configuracion.modoDebug) {
        console.log(`Iniciando cálculo de nómina para empleado: ${empleado.id}, período: ${periodo.id}`);
      }

      // Fase 1: Cálculo de salario base
      const resultadoSalarioBase = await this.calcularSalarioBase(empleado, configuracionLegal);

      // Fase 2: Cálculo de horas extras
      const resultadoHorasExtras = await this.calcularHorasExtras(
        empleado,
        datosAdicionales?.horasExtras || [],
        periodo,
        configuracionLegal
      );

      // Fase 3: Cálculo de comisiones
      const resultadoComisiones = await this.calcularComisiones(
        empleado,
        datosAdicionales?.comisiones || [],
        { fechaInicio: periodo.fechaInicio, fechaFin: periodo.fechaFin },
        configuracionLegal
      );

      // Fase 4: Cálculo de ingresos totales
      const ingresosTotales = this.calcularIngresosTotales(
        resultadoSalarioBase.salarioFinal,
        resultadoHorasExtras.totalValorHorasExtras,
        resultadoComisiones.totalComisiones
      );

      // Fase 5: Cálculo de seguridad social
      const resultadoSeguridadSocial = await this.calcularSeguridadSocial(
        empleado,
        ingresosTotales,
        configuracionLegal
      );

      // Fase 6: Cálculo de retenciones
      const resultadoRetenciones = await this.calcularRetenciones(
        empleado,
        ingresosTotales,
        datosAdicionales?.rentasExentas || 0,
        datosAdicionales?.deducciones || {},
        configuracionLegal
      );

      // Fase 7: Cálculo de prestaciones sociales
      const resultadoPrestaciones = await this.calcularPrestaciones(
        empleado,
        resultadoSalarioBase.salarioFinal,
        configuracionLegal,
        datosAdicionales
      );

      // Fase 8: Consolidar liquidación final
      const liquidacion = this.consolidarLiquidacion(
        empleado,
        periodo,
        resultadoSalarioBase,
        resultadoHorasExtras,
        resultadoComisiones,
        resultadoPrestaciones,
        resultadoSeguridadSocial,
        resultadoRetenciones,
        ingresosTotales
      );

      // Fase 9: Validaciones finales y consistencia
      if (this.configuracion.validarLimitesLegales) {
        this.validarConsistenciaLiquidacion(liquidacion, configuracionLegal);
      }

      const tiempoTotal = Date.now() - inicioCalculo;

      // Generar resumen
      const resumen = {
        totalDevengado: liquidacion.devengados.totalDevengado,
        totalDeducciones: liquidacion.deducciones.totalDeducciones,
        totalAportes: liquidacion.aportes.totalAportes,
        netoAPagar: liquidacion.netoAPagar,
        costoTotalEmpresa: liquidacion.costoTotal,
      };

      if (this.configuracion.modoDebug) {
        console.log(`Cálculo de nómina completado en ${tiempoTotal}ms`);
        console.log(`Resumen: Devengado: $${resumen.totalDevengado.toLocaleString('es-CO')}, Neto: $${resumen.netoAPagar.toLocaleString('es-CO')}`);
      }

      return {
        liquidacion,
        logs: this.logsCalculo,
        tiempoTotal,
        resumen,
      };

    } catch (error) {
      this.registrarLog('MotorNomina', 'ERROR', 'calcularNominaCompleta', {
        error: error instanceof Error ? error.message : 'Error desconocido',
        empleadoId: empleado?.id || 'desconocido',
        periodoId: periodo?.id || 'desconocido',
      });
      throw error;
    }
  }

  /**
   * Calcula nómina para múltiples empleados (procesamiento por lote)
   */
  public async calcularNominaLote(
    empleados: Empleado[],
    periodo: PeriodoNomina,
    configuracionLegal: ConfiguracionLegal,
    datosAdicionalesPorEmpleado: Record<string, any> = {}
  ): Promise<{
    liquidaciones: Array<{
      empleado: Empleado;
      liquidacion: LiquidacionNomina;
      resumen: any;
    }>;
    resumenGeneral: {
      totalEmpleados: number;
      totalDevengado: number;
      totalDeducciones: number;
      totalAportes: number;
      totalNetoAPagar: number;
      totalCostoEmpresa: number;
      promedioPorEmpleado: number;
    };
    tiempoTotal: number;
    errores: Array<{ empleadoId: string; error: string }>;
  }> {
    const inicioLote = Date.now();
    const liquidaciones = [];
    const errores = [];

    for (const empleado of empleados) {
      try {
        const datosAdicionales = datosAdicionalesPorEmpleado[empleado.id] || {};
        const resultado = await this.calcularNominaCompleta(
          empleado,
          periodo,
          configuracionLegal,
          datosAdicionales
        );

        liquidaciones.push({
          empleado,
          liquidacion: resultado.liquidacion,
          resumen: resultado.resumen,
        });

      } catch (error) {
        errores.push({
          empleadoId: empleado.id,
          error: error instanceof Error ? error.message : 'Error desconocido',
        });
        console.error(`Error calculando nómina para empleado ${empleado.id}:`, error);
      }
    }

    const tiempoTotal = Date.now() - inicioLote;

    // Calcular resumen general
    const resumenGeneral = {
      totalEmpleados: liquidaciones.length,
      totalDevengado: liquidaciones.reduce((sum, l) => sum + l.resumen.totalDevengado, 0),
      totalDeducciones: liquidaciones.reduce((sum, l) => sum + l.resumen.totalDeducciones, 0),
      totalAportes: liquidaciones.reduce((sum, l) => sum + l.resumen.totalAportes, 0),
      totalNetoAPagar: liquidaciones.reduce((sum, l) => sum + l.resumen.netoAPagar, 0),
      totalCostoEmpresa: liquidaciones.reduce((sum, l) => sum + l.resumen.costoTotalEmpresa, 0),
      promedioPorEmpleado: liquidaciones.length > 0
        ? liquidaciones.reduce((sum, l) => sum + l.resumen.netoAPagar, 0) / liquidaciones.length
        : 0,
    };

    return {
      liquidaciones,
      resumenGeneral,
      tiempoTotal,
      errores,
    };
  }

  /**
   * Métodos privados de cálculo por fases
   */
  private async calcularSalarioBase(empleado: Empleado, configuracionLegal: ConfiguracionLegal) {
    // Por ahora, usar directamente el salario base del empleado
    // En una implementación completa, esto llamaría al AgenteSalarioBase con los parámetros adecuados
    const resultado = {
      empleadoId: empleado.id,
      cargoId: empleado.cargo,
      salarioBaseCargo: empleado.salarioBase,
      bonificacionAntiguedad: 0,
      ajusteZona: 0,
      salarioFinal: empleado.salarioBase,
      auxilioTransporte: empleado.salarioBase <= 2600000 ? 200000 : 0,
      detalles: {
        fechaCalculo: new Date(),
        nivelExperiencia: 'JUNIOR' as any,
        antiguedadMeses: Math.floor((Date.now() - empleado.fechaIngreso.getTime()) / (1000 * 60 * 60 * 24 * 30)),
        zonaTrabajo: empleado.centroCosto,
      },
    };

    this.registrarLog('AgenteSalarioBase', 'CALCULO', 'calcularSalarioBase', {
      empleadoId: empleado.id,
      salarioBase: resultado.salarioFinal,
    });

    return resultado;
  }

  private async calcularHorasExtras(
    empleado: Empleado,
    registros: RegistroHorasExtras[],
    periodo: { fechaInicio: Date; fechaFin: Date },
    configuracionLegal: ConfiguracionLegal
  ) {
    const resultado = await this.agentes.horasExtras.calcularHorasExtras(
      empleado,
      registros,
      periodo,
      configuracionLegal
    );

    this.registrarLog('AgenteHorasExtras', 'CALCULO', 'calcularHorasExtras', {
      empleadoId: empleado.id,
      totalHoras: resultado.totalHorasExtras,
      totalValor: resultado.totalValorHorasExtras,
    });

    return resultado;
  }

  private async calcularComisiones(
    empleado: Empleado,
    registros: RegistroComision[],
    periodo: { fechaInicio: Date; fechaFin: Date },
    configuracionLegal: ConfiguracionLegal
  ) {
    const resultado = await this.agentes.comisiones.calcularComisiones(
      empleado,
      registros,
      periodo,
      configuracionLegal
    );

    this.registrarLog('AgenteComisiones', 'CALCULO', 'calcularComisiones', {
      empleadoId: empleado.id,
      totalComisiones: resultado.totalComisiones,
    });

    return resultado;
  }

  private calcularIngresosTotales(
    salarioBase: number,
    valorHorasExtras: number,
    valorComisiones: number
  ): number {
    const auxilioTransporte = salarioBase <= 2600000 ? 200000 : 0; // SMLV 2025 * 2
    return salarioBase + valorHorasExtras + valorComisiones + auxilioTransporte;
  }

  private async calcularSeguridadSocial(
    empleado: Empleado,
    ingresosTotales: number,
    configuracionLegal: ConfiguracionLegal
  ) {
    const resultado = await this.agentes.seguridadSocial.calcularSeguridadSocial(
      empleado,
      ingresosTotales,
      configuracionLegal
    );

    this.registrarLog('AgenteSeguridadSocial', 'CALCULO', 'calcularSeguridadSocial', {
      empleadoId: empleado.id,
      totalAportesEmpleado: resultado.totalAportesEmpleado,
      totalAportesEmpleador: resultado.totalAportesEmpleador,
    });

    return resultado;
  }

  private async calcularRetenciones(
    empleado: Empleado,
    ingresosTotales: number,
    rentasExentas: number,
    deducciones: any,
    configuracionLegal: ConfiguracionLegal
  ) {
    const resultado = await this.agentes.retenciones.calcularRetencionFuente(
      empleado,
      ingresosTotales,
      deducciones,
      rentasExentas,
      configuracionLegal
    );

    this.registrarLog('AgenteRetenciones', 'CALCULO', 'calcularRetencionFuente', {
      empleadoId: empleado.id,
      retencionFinal: resultado.retencionFinal,
    });

    return resultado;
  }

  private async calcularPrestaciones(
    empleado: Empleado,
    salarioBase: number,
    configuracionLegal: ConfiguracionLegal,
    datosAdicionales?: any
  ) {
    const diasTrabajados = this.calcularDiasTrabajados(empleado, datosAdicionales);

    const resultado = await this.agentes.prestaciones.calcularPrestaciones(
      empleado,
      diasTrabajados,
      undefined, // salarioPromedio - usar salario base del empleado
      configuracionLegal
    );

    this.registrarLog('AgentePrestaciones', 'CALCULO', 'calcularPrestaciones', {
      empleadoId: empleado.id,
      diasTrabajados,
    });

    return resultado;
  }

  private consolidarLiquidacion(
    empleado: Empleado,
    periodo: PeriodoNomina,
    salarioBase: any,
    horasExtras: any,
    comisiones: any,
    prestaciones: any,
    seguridadSocial: any,
    retenciones: any,
    ingresosTotales: number
  ): LiquidacionNomina {
    const auxilioTransporte = salarioBase.salarioFinal <= 2600000 ? 200000 : 0;

    // Extraer solo los datos de horas extras para la liquidación
    const horasExtrasLiquidacion = {
      horasOrdinarias: 0,
      horasExtrasDiurnas: horasExtras.horasExtras?.DIURNA?.cantidad || 0,
      horasExtrasNocturnas: horasExtras.horasExtras?.NOCTURNA?.cantidad || 0,
      horasDominicales: horasExtras.horasExtras?.DOMINICAL?.cantidad || 0,
      horasExtrasNocturnaDominical: horasExtras.horasExtras?.DOMINICAL_NOCTURNA?.cantidad || 0,
      valorHoraOrdinaria: horasExtras.valorHoraOrdinaria || 0,
      valorHorasExtrasDiurnas: horasExtras.horasExtras?.DIURNA?.valorTotal || 0,
      valorHorasExtrasNocturnas: horasExtras.horasExtras?.NOCTURNA?.valorTotal || 0,
      valorHorasDominicales: horasExtras.horasExtras?.DOMINICAL?.valorTotal || 0,
      valorHorasExtrasNocturnaDominical: horasExtras.horasExtras?.DOMINICAL_NOCTURNA?.valorTotal || 0,
      totalHorasExtras: horasExtras.totalHorasExtras || 0,
    };

    return {
      empleado,
      periodo,
      salarioBase: salarioBase.salarioFinal,
      devengados: {
        salarioBasico: salarioBase.salarioFinal,
        horasExtras: horasExtrasLiquidacion,
        comisiones: comisiones.totalComisiones,
        bonificaciones: 0,
        auxilioTransporte,
        otros: 0,
        totalDevengado: ingresosTotales,
      },
      deducciones: {
        seguridadSocial: seguridadSocial.seguridadSocial,
        retencionFuente: retenciones,
        prestamos: 0,
        embargos: 0,
        otros: 0,
        totalDeducciones: seguridadSocial.totalAportesEmpleado + retenciones.retencionFinal,
      },
      aportes: {
        seguridadSocial: seguridadSocial.seguridadSocial,
        parafiscales: seguridadSocial.parafiscales!,
        totalAportes: seguridadSocial.totalCotizacion,
      },
      prestaciones,
      netoAPagar: ingresosTotales - (seguridadSocial.totalAportesEmpleado + retenciones.retencionFinal),
      costoTotal: ingresosTotales + seguridadSocial.totalAportesEmpleador + (seguridadSocial.parafiscales?.total || 0),
    };
  }

  /**
   * Métodos de validación y utilidades
   */
  private validarDatosIniciales(
    empleado: Empleado,
    periodo: PeriodoNomina,
    configuracionLegal: ConfiguracionLegal
  ): void {
    if (!empleado || !empleado.id) {
      throw new Error('El empleado es requerido');
    }

    if (!periodo || !periodo.id) {
      throw new Error('El período de nómina es requerido');
    }

    if (!configuracionLegal || !configuracionLegal.SMLV_2025) {
      throw new Error('La configuración legal es requerida');
    }

    if (!empleado.activo) {
      throw new Error(`El empleado ${empleado.id} no está activo`);
    }
  }

  private validarConsistenciaLiquidacion(liquidacion: LiquidacionNomina, configuracionLegal: ConfiguracionLegal): void {
    // Validar que el neto a pagar no sea negativo
    if (liquidacion.netoAPagar < 0) {
      throw new Error('El neto a pagar no puede ser negativo');
    }

    // Validar que los devengados sean consistentes
    if (liquidacion.devengados.totalDevengado < liquidacion.salarioBase) {
      throw new Error('El total devengado no puede ser inferior al salario base');
    }

    // Validar límites legales de horas extras
    if (liquidacion.devengados.horasExtras.totalHorasExtras > 48) {
      console.warn(`Advertencia: El empleado ${liquidacion.empleado.id} excede el límite mensual de horas extras`);
    }
  }

  private calcularDiasTrabajados(empleado: Empleado, datosAdicionales?: any): number {
    const diasVacaciones = datosAdicionales?.diasVacaciones || 0;
    const diasIncapacidad = datosAdicionales?.diasIncapacidad || 0;
    const diasLicencia = datosAdicionales?.diasLicencia || 0;

    // Para cálculo mensual, asumimos 30 días
    return Math.max(0, 30 - diasVacaciones - diasIncapacidad - diasLicencia);
  }

  private registrarLog(
    agente: string,
    tipo: 'CALCULO' | 'VALIDACION' | 'ERROR',
    concepto: string,
    datos: Record<string, any>
  ): void {
    const log: LogCalculoNomina = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      empleadoId: datos.empleadoId || '',
      periodoId: datos.periodoId || '',
      agente,
      concepto,
      valoresEntrada: datos,
      valorCalculado: datos.valorCalculado || 0,
      timestamp: new Date(),
      usuario: 'system',
    };

    this.logsCalculo.push(log);

    if (this.configuracion.modoDebug) {
      console.log(`[${agente}] ${concepto}:`, datos);
    }
  }

  /**
   * Métodos públicos de consulta y reportes
   */
  public obtenerLogsCalculo(): LogCalculoNomina[] {
    return [...this.logsCalculo];
  }

  public limpiarLogs(): void {
    this.logsCalculo = [];
  }

  public obtenerConfiguracion(): ConfiguracionMotor {
    return { ...this.configuracion };
  }

  public actualizarConfiguracion(nuevaConfiguracion: Partial<ConfiguracionMotor>): void {
    this.configuracion = { ...this.configuracion, ...nuevaConfiguracion };
  }

  /**
   * Genera reporte de rendimiento de los agentes
   */
  public generarReporteRendimiento(): {
    totalCalculos: number;
    tiempoPromedio: number;
    agentes: Record<string, { llamadas: number; tiempoTotal: number; tiempoPromedio: number }>;
  } {
    const agentesStats: Record<string, { llamadas: number; tiempoTotal: number }> = {};

    this.logsCalculo.forEach(log => {
      if (!agentesStats[log.agente]) {
        agentesStats[log.agente] = { llamadas: 0, tiempoTotal: 0 };
      }
      agentesStats[log.agente].llamadas++;
    });

    const reporte = {
      totalCalculos: this.logsCalculo.length,
      tiempoPromedio: 0,
      agentes: {} as Record<string, { llamadas: number; tiempoTotal: number; tiempoPromedio: number }>,
    };

    Object.entries(agentesStats).forEach(([agente, stats]) => {
      reporte.agentes[agente] = {
        llamadas: stats.llamadas,
        tiempoTotal: stats.tiempoTotal,
        tiempoPromedio: stats.llamadas > 0 ? stats.tiempoTotal / stats.llamadas : 0,
      };
    });

    return reporte;
  }
}