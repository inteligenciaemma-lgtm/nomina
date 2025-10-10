import { AgenteCalculo } from './AgenteCalculo';
import {
  Empleado,
  ConfiguracionLegal,
  CalculoPrestaciones
} from '../types/nomina.types';

/**
 * Agente de IA especializado en el cálculo de prestaciones sociales colombianas
 *
 * Funcionalidades:
 * - Cálculo de cesantías (Ley 50 de 1990)
 * - Cálculo de intereses sobre cesantías (12% anual)
 * - Cálculo de prima de servicios (media mensualizada)
 * - Cálculo de vacaciones (15 días hábiles por año trabajado)
 * - Aplicación de topes legales y proporcionalidad
 * - Manejo de días laborados y periodos de liquidación
 *
 * @class AgentePrestaciones
 * @extends AgenteCalculo
 * @version 1.0.0
 */
export class AgentePrestaciones extends AgenteCalculo {
  /**
   * Porcentajes y factores legales para cálculo de prestaciones
   */
  private static readonly FACTORES_LEGALES = {
    CESANTIAS: 1/12, // 8.333...% del salario (1 mes por año trabajado / 12)
    INTERESES_CESANTIAS: 12, // 12% anual sobre cesantías
    PRIMA_SERVICIOS: 1/12, // 8.333...% del salario (media mensualizada)
    VACACIONES: 15/360, // 4.166...% del salario (15 días hábiles por año / 360 días comerciales)
    DIAS_VACACIONES_ANIO: 15, // 15 días hábiles de vacaciones por año
    MESES_ANIO: 12,
    DIAS_MES_PROMEDIO: 30, // Para cálculos proporcionales
    DIAS_ANIO_COMERCIALES: 360 // Para cálculos de vacaciones
  };

  /**
   * Topes legales y restricciones según legislación colombiana
   */
  private static readonly TOPES_LEGALES = {
    SALARIO_MINIMO_VACACIONES: 2, // Máximo 2 SMLV para cálculo de vacaciones
    INCLUIRE_TRANSPORTE: false, // El auxilio de transporte no se incluye para prestaciones
    MESES_MINIMO_RETROACTIVO: 3, // Mínimo 3 meses para liquidar retroactivamente
  };

  /**
   * Referencias legales para cálculos de prestaciones
   */
  private static readonly REFERENCIAS_LEGALES = {
    CESANTIAS: 'Ley 50 de 1990 - Artículo 102: Cesantías',
    INTERESES: 'Ley 50 de 1990 - Artículo 103: Intereses sobre cesantías',
    PRIMA: 'Ley 50 de 1990 - Artículo 306: Prima de servicios',
    VACACIONES: 'Código Sustantivo del Trabajo - Artículo 186: Vacaciones remuneradas',
    RETROACTIVIDAD: 'Decreto 2351 de 1965: Liquidación de prestaciones retroactivas'
  };

  /**
   * Configuración de cálculo de prestaciones
   */
  private configuracion: {
    incluirAuxilioTransporte: boolean;
    redondearValores: boolean;
    usarSalarioPromedio: boolean;
    mesesMinimoRetroactivo: number;
  };

  constructor(configuracion?: {
    incluirAuxilioTransporte?: boolean;
    redondearValores?: boolean;
    usarSalarioPromedio?: boolean;
    mesesMinimoRetroactivo?: number;
  }) {
    super('AgentePrestaciones');

    this.configuracion = {
      incluirAuxilioTransporte: configuracion?.incluirAuxilioTransporte ?? AgentePrestaciones.TOPES_LEGALES.INCLUIRE_TRANSPORTE,
      redondearValores: configuracion?.redondearValores ?? true,
      usarSalarioPromedio: configuracion?.usarSalarioPromedio ?? false,
      mesesMinimoRetroactivo: configuracion?.mesesMinimoRetroactivo ?? AgentePrestaciones.TOPES_LEGALES.MESES_MINIMO_RETROACTIVO,
    };
  }

  /**
   * Calcula todas las prestaciones sociales para un empleado en un período específico
   *
   * @param empleado Empleado para calcular prestaciones
   * @param diasTrabajados Días efectivamente trabajados en el período
   * @param salarioPromedio Salario promedio del período (opcional, usa salario base si no se proporciona)
   * @param configuracionLegal Configuración legal vigente
   * @param fechaCalculo Fecha para el cálculo (por defecto hoy)
   * @returns Resultado completo del cálculo de prestaciones
   */
  public async calcularPrestaciones(
    empleado: Empleado,
    diasTrabajados: number,
    salarioPromedio?: number,
    configuracionLegal?: ConfiguracionLegal,
    fechaCalculo: Date = new Date()
  ): Promise<CalculoPrestaciones> {
    return this.ejecutarConMedicion('calcularPrestaciones', async () => {
      this.logger.info(`Calculando prestaciones para empleado: ${empleado.id}, días trabajados: ${diasTrabajados}`);

      try {
        // Validar datos requeridos
        if (!empleado || diasTrabajados <= 0) {
          throw new Error('Datos inválidos para cálculo de prestaciones');
        }

        // Validación adicional de salario
        if (!empleado.salarioBase || empleado.salarioBase <= 0) {
          throw new Error('Datos inválidos para cálculo de prestaciones');
        }

        // Determinar salario base para cálculos
        const salarioBaseCalculo = salarioPromedio && salarioPromedio > 0
          ? salarioPromedio
          : empleado.salarioBase;

        // Calcular días trabajados proporcionales al año
        const diasAnioTrabajados = this.calcularDiasAnioTrabajados(
          empleado.fechaIngreso,
          diasTrabajados,
          fechaCalculo
        );

        // Calcular cada prestación
        const cesantias = this.calcularCesantias(salarioBaseCalculo, diasTrabajados);
        const interesesCesantias = this.calcularInteresesCesantias(cesantias, diasTrabajados);
        const primaServicios = this.calcularPrimaServicios(salarioBaseCalculo, diasTrabajados);
        const vacaciones = this.calcularVacaciones(salarioBaseCalculo, diasTrabajados);

        const resultado: CalculoPrestaciones = {
          cesantias,
          interesesCesantias,
          primaServicios,
          vacaciones,
          diasTrabajados,
          salarioPromedio: salarioBaseCalculo,
        };

        this.logger.info(`Cálculo completado. Cesantías: $${cesantias.toLocaleString('es-CO')}, Prima: $${primaServicios.toLocaleString('es-CO')}`);
        return resultado;

      } catch (error) {
        this.logger.error(`Error en cálculo de prestaciones: ${error}`);
        throw new Error(`Error en AgentePrestaciones: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Calcula días trabajados en el año para proporcionalidad
   */
  private calcularDiasAnioTrabajados(fechaIngreso: Date, diasTrabajados: number, fechaCalculo: Date): number {
    const fechaIngresoDate = new Date(fechaIngreso);
    const fechaCalculoDate = new Date(fechaCalculo);

    // Si el empleado lleva menos de un año, calcular proporcional
    const milisegundosDia = 1000 * 60 * 60 * 24;
    const diasTotalesEmpleado = Math.floor((fechaCalculoDate.getTime() - fechaIngresoDate.getTime()) / milisegundosDia);

    return Math.min(diasTotalesEmpleado, 365);
  }

  /**
   * Calcula cesantías (8.33% del salario por días trabajados)
   */
  private calcularCesantias(salarioBase: number, diasTrabajados: number): number {
    // Cálculo: salario * (1/12) * (dias trabajados / 30)
    const cesantias = salarioBase * AgentePrestaciones.FACTORES_LEGALES.CESANTIAS * (diasTrabajados / AgentePrestaciones.FACTORES_LEGALES.DIAS_MES_PROMEDIO);

    return this.configuracion.redondearValores ? this.redondearFinanciero(cesantias) : cesantias;
  }

  /**
   * Calcula intereses sobre cesantías (12% anual)
   */
  private calcularInteresesCesantias(cesantias: number, diasTrabajados: number): number {
    const factorDiario = AgentePrestaciones.FACTORES_LEGALES.INTERESES_CESANTIAS / 100 / 365;
    const intereses = cesantias * factorDiario * diasTrabajados;

    return this.configuracion.redondearValores ? this.redondearFinanciero(intereses) : intereses;
  }

  /**
   * Calcula prima de servicios (8.33% del salario)
   */
  private calcularPrimaServicios(salarioBase: number, diasTrabajados: number): number {
    // Cálculo: salario * (1/12) * (dias trabajados / 30)
    const prima = salarioBase * AgentePrestaciones.FACTORES_LEGALES.PRIMA_SERVICIOS * (diasTrabajados / AgentePrestaciones.FACTORES_LEGALES.DIAS_MES_PROMEDIO);

    return this.configuracion.redondearValores ? this.redondearFinanciero(prima) : prima;
  }

  /**
   * Calcula vacaciones (15 días hábiles por año trabajado)
   */
  private calcularVacaciones(salarioBase: number, diasTrabajados: number): number {
    // Para vacaciones, el salario no puede exceder 2 SMLV según ley
    const salarioTopeVacaciones = Math.min(salarioBase, this.getTopeVacaciones());

    // Cálculo: salario * (15 días vacaciones / 360 días año) * (dias trabajados / 30 días mes)
    const vacaciones = salarioTopeVacaciones * AgentePrestaciones.FACTORES_LEGALES.VACACIONES * (diasTrabajados / AgentePrestaciones.FACTORES_LEGALES.DIAS_MES_PROMEDIO);

    return this.configuracion.redondearValores ? this.redondearFinanciero(vacaciones) : vacaciones;
  }

  /**
   * Obtiene el tope salarial para cálculo de vacaciones (2 SMLV)
   */
  private getTopeVacaciones(): number {
    // Usar SMLV 2025 como referencia
    const SMLV_2025 = 1461500;
    return SMLV_2025 * AgentePrestaciones.TOPES_LEGALES.SALARIO_MINIMO_VACACIONES;
  }

  /**
   * Calcula prestaciones acumuladas para un período específico
   */
  public async calcularPrestacionesAcumuladas(
    empleado: Empleado,
    fechaInicio: Date,
    fechaFin: Date,
    configuracionLegal?: ConfiguracionLegal
  ): Promise<{
    periodo: { fechaInicio: Date; fechaFin: Date };
    diasTrabajados: number;
    prestaciones: CalculoPrestaciones;
    totalPrestaciones: number;
    detallePorMes: Array<{
      mes: number;
      anio: number;
      diasTrabajados: number;
      cesantias: number;
      intereses: number;
      prima: number;
      vacaciones: number;
    }>;
  }> {
    return this.ejecutarConMedicion('calcularPrestacionesAcumuladas', async () => {
      this.logger.info(`Calculando prestaciones acumuladas para empleado: ${empleado.id}`);

      try {
        const milisegundosDia = 1000 * 60 * 60 * 24;
        const diasTotalesPeriodo = Math.ceil((fechaFin.getTime() - fechaInicio.getTime()) / milisegundosDia);

        // Calcular prestaciones totales del período
        const prestacionesTotales = await this.calcularPrestaciones(
          empleado,
          diasTotalesPeriodo,
          undefined,
          configuracionLegal,
          fechaFin
        );

        // Generar detalle por mes (simplificado)
        const detallePorMes = this.generarDetalleMensual(
          empleado,
          fechaInicio,
          fechaFin,
          configuracionLegal
        );

        const totalPrestaciones =
          prestacionesTotales.cesantias +
          prestacionesTotales.interesesCesantias +
          prestacionesTotales.primaServicios +
          prestacionesTotales.vacaciones;

        return {
          periodo: { fechaInicio, fechaFin },
          diasTrabajados: diasTotalesPeriodo,
          prestaciones: prestacionesTotales,
          totalPrestaciones,
          detallePorMes
        };

      } catch (error) {
        this.logger.error(`Error en cálculo de prestaciones acumuladas: ${error}`);
        throw new Error(`Error en AgentePrestaciones: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Genera detalle mensual de prestaciones (simplificado)
   */
  private generarDetalleMensual(
    empleado: Empleado,
    fechaInicio: Date,
    fechaFin: Date,
    configuracionLegal?: ConfiguracionLegal
  ): Array<{
    mes: number;
    anio: number;
    diasTrabajados: number;
    cesantias: number;
    intereses: number;
    prima: number;
    vacaciones: number;
  }> {
    const detalle = [];
    const fechaActual = new Date(fechaInicio);

    while (fechaActual <= fechaFin) {
      const mes = fechaActual.getMonth();
      const anio = fechaActual.getFullYear();

      // Calcular días del mes (simplificado - asumimos 30 días)
      const diasMes = 30;

      // Calcular prestaciones del mes
      const cesantias = this.calcularCesantias(empleado.salarioBase, diasMes);
      const intereses = this.calcularInteresesCesantias(cesantias, diasMes);
      const prima = this.calcularPrimaServicios(empleado.salarioBase, diasMes);
      const vacaciones = this.calcularVacaciones(empleado.salarioBase, diasMes);

      detalle.push({
        mes,
        anio,
        diasTrabajados: diasMes,
        cesantias,
        intereses,
        prima,
        vacaciones
      });

      // Avanzar al siguiente mes
      fechaActual.setMonth(fechaActual.getMonth() + 1);
      fechaActual.setDate(1);
    }

    return detalle;
  }

  /**
   * Calcula liquidación de prestaciones por retiro (liquidación final)
   */
  public async calcularLiquidacionRetiro(
    empleado: Empleado,
    fechaRetiro: Date,
    ultimaFechaLiquidacion: Date,
    configuracionLegal?: ConfiguracionLegal
  ): Promise<{
    fechaRetiro: Date;
    diasTrabajadosUltimoPeriodo: number;
    prestacionesPeriodo: CalculoPrestaciones;
    totalPrestacionesPeriodo: number;
    observaciones: string[];
  }> {
    return this.ejecutarConMedicion('calcularLiquidacionRetiro', async () => {
      this.logger.info(`Calculando liquidación por retiro para empleado: ${empleado.id}`);

      try {
        const milisegundosDia = 1000 * 60 * 60 * 24;
        const diasUltimoPeriodo = Math.ceil((fechaRetiro.getTime() - ultimaFechaLiquidacion.getTime()) / milisegundosDia);

        if (diasUltimoPeriodo < this.configuracion.mesesMinimoRetroactivo * 30) {
          throw new Error(`El período mínimo para liquidación es de ${this.configuracion.mesesMinimoRetroactivo} meses`);
        }

        const prestacionesPeriodo = await this.calcularPrestaciones(
          empleado,
          diasUltimoPeriodo,
          undefined,
          configuracionLegal,
          fechaRetiro
        );

        const totalPrestaciones =
          prestacionesPeriodo.cesantias +
          prestacionesPeriodo.interesesCesantias +
          prestacionesPeriodo.primaServicios +
          prestacionesPeriodo.vacaciones;

        const observaciones = [
          `Liquidación por retiro hasta ${fechaRetiro.toLocaleDateString('es-CO')}`,
          `Días trabajados en último período: ${diasUltimoPeriodo}`,
          `Base legal: ${AgentePrestaciones.REFERENCIAS_LEGALES.RETROACTIVIDAD}`
        ];

        return {
          fechaRetiro,
          diasTrabajadosUltimoPeriodo: diasUltimoPeriodo,
          prestacionesPeriodo,
          totalPrestacionesPeriodo: totalPrestaciones,
          observaciones
        };

      } catch (error) {
        this.logger.error(`Error en liquidación por retiro: ${error}`);
        throw new Error(`Error en AgentePrestaciones: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Valida que los datos para cálculo de prestaciones sean correctos
   */
  public validarDatosPrestaciones(
    empleado: Empleado,
    diasTrabajados: number,
    fechaCalculo?: Date
  ): { valido: boolean; errores: string[] } {
    const errores: string[] = [];

    // Validar empleado
    if (!empleado || !empleado.id) {
      errores.push('El empleado es requerido');
    }

    if (!empleado.salarioBase || empleado.salarioBase <= 0) {
      errores.push('El salario base debe ser mayor a cero');
    }

    if (!empleado.fechaIngreso) {
      errores.push('La fecha de ingreso es requerida');
    }

    // Validar días trabajados
    if (!diasTrabajados || diasTrabajados <= 0) {
      errores.push('Los días trabajados deben ser mayores a cero');
    }

    if (diasTrabajados > 366) {
      errores.push('Los días trabajados no pueden exceder un año');
    }

    // Validar fechas
    if (fechaCalculo && new Date(fechaCalculo) < new Date(empleado.fechaIngreso)) {
      errores.push('La fecha de cálculo no puede ser anterior a la fecha de ingreso');
    }

    return {
      valido: errores.length === 0,
      errores
    };
  }

  /**
   * Genera reporte de prestaciones para múltiples empleados
   */
  public generarReportePrestaciones(resultados: Array<{
    empleadoId: string;
    empleadoNombre: string;
    prestaciones: CalculoPrestaciones;
    fechaCalculo: Date;
  }>): {
    totalEmpleados: number;
    totalCesantias: number;
    totalIntereses: number;
    totalPrimas: number;
    totalVacaciones: number;
    granTotalPrestaciones: number;
    promedioPorEmpleado: {
      cesantias: number;
      intereses: number;
      primas: number;
      vacaciones: number;
    };
    empleadosMayorCesantias: Array<{
      empleadoId: string;
      empleadoNombre: string;
      cesantias: number;
    }>;
  } {
    const totalEmpleados = resultados.length;
    const totalCesantias = resultados.reduce((sum, r) => sum + r.prestaciones.cesantias, 0);
    const totalIntereses = resultados.reduce((sum, r) => sum + r.prestaciones.interesesCesantias, 0);
    const totalPrimas = resultados.reduce((sum, r) => sum + r.prestaciones.primaServicios, 0);
    const totalVacaciones = resultados.reduce((sum, r) => sum + r.prestaciones.vacaciones, 0);
    const granTotal = totalCesantias + totalIntereses + totalPrimas + totalVacaciones;

    // Empleados con mayores cesantías
    const empleadosMayorCesantias = resultados
      .map(r => ({
        empleadoId: r.empleadoId,
        empleadoNombre: r.empleadoNombre,
        cesantias: r.prestaciones.cesantias
      }))
      .sort((a, b) => b.cesantias - a.cesantias)
      .slice(0, 10);

    return {
      totalEmpleados,
      totalCesantias,
      totalIntereses,
      totalPrimas,
      totalVacaciones,
      granTotalPrestaciones: granTotal,
      promedioPorEmpleado: {
        cesantias: totalEmpleados > 0 ? totalCesantias / totalEmpleados : 0,
        intereses: totalEmpleados > 0 ? totalIntereses / totalEmpleados : 0,
        primas: totalEmpleados > 0 ? totalPrimas / totalEmpleados : 0,
        vacaciones: totalEmpleados > 0 ? totalVacaciones / totalEmpleados : 0,
      },
      empleadosMayorCesantias
    };
  }
}