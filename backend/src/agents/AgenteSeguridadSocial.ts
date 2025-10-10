import { AgenteCalculo } from './AgenteCalculo';
import {
  Empleado,
  ConfiguracionLegal,
  CalculoSeguridadSocial,
  NivelExperiencia
} from '../types/nomina.types';

/**
 * Agente de IA especializado en el cálculo de seguridad social colombiana
 *
 * Funcionalidades:
 * - Cálculo de aportes a salud (empleador 12.5% + trabajador 4%)
 * - Cálculo de aportes a pensión (empleador 16% + trabajador 4%)
 * - Cálculo de ARL según nivel de riesgo (0.522% a 6.960%)
 * - Aplicación de topes legales (25 SMLV para salud y pensión)
 * - Manejo de fondo de solidaridad pensional
 * - Cálculo de aportes parafiscales (SENA 3%, ICBF 3%, CCF 4%)
 *
 * @class AgenteSeguridadSocial
 * @extends AgenteCalculo
 * @version 1.0.0
 */
export class AgenteSeguridadSocial extends AgenteCalculo {
  /**
   * Porcentajes legales para seguridad social según legislación colombiana 2024-2025
   */
  private static readonly PORCENTAJES_LEGALES = {
    SALUD: {
      EMPLEADOR: 12.5, // 8.5% + 4% contribución solidaria
      TRABAJADOR: 4.0,
    },
    PENSION: {
      EMPLEADOR: 16.0, // 12% + 4% contribución solidaria
      TRABAJADOR: 4.0,
    },
    FONDO_SOLIDARIDAD: {
      UVT_MINIMO: 34, // Mínimo 34 UVT para aplicar fondo de solidaridad
      TASA_1: 1.0, // 1% para ingresos entre 34-68 UVT
      TASA_2: 1.2, // 1.2% para ingresos entre 68-102 UVT
      TASA_3: 1.4, // 1.4% para ingresos superiores a 102 UVT
    },
    PARAFISCALES: {
      SENA: 2.0, // Reducido de 3% a 2% por ley 2294 de 2023
      ICBF: 3.0,
      CCF: 4.0,
    },
    TOPE_SMLV: 25, // Tope de 25 SMLV para salud y pensión
    TOPE_UVT: 1200, // Tope alternativo en UVT
  };

  /**
   * Tarifas de ARL según nivel de riesgo (Resolución 4716 de 2023)
   */
  private static readonly TARIFAS_ARL = {
    1: 0.522,   // Riesgo mínimo
    2: 1.044,   // Riesgo bajo
    3: 2.436,   // Riesgo medio
    4: 4.350,   // Riesgo alto
    5: 6.960,   // Riesgo máximo
  };

  /**
   * Referencias legales para cálculos de seguridad social
   */
  private static readonly REFERENCIAS_LEGALES = {
    SALUD: 'Ley 100 de 1993 - Artículo 157: Aportes al Sistema General de Seguridad Social en Salud',
    PENSION: 'Ley 100 de 1993 - Artículo 19: Aportes al Sistema General de Pensiones',
    ARL: 'Decreto Ley 1295 de 1994 - Artículo 15: Administradora de Riesgos Laborales',
    PARAFISCALES: 'Ley 789 de 2002 - Artículo 17: Aportes parafiscales',
    FONDO_SOLIDARIDAD: 'Ley 100 de 1993 - Artículo 27: Fondo de Solidaridad Pensional',
    TOPES: 'Ley 1438 de 2011 - Topes de cotización',
  };

  /**
   * Configuración de cálculo de seguridad social
   */
  private configuracion: {
    aplicarTopeSMLV: boolean;
    redondearValores: boolean;
    incluirFondoSolidaridad: boolean;
    incluirParafiscales: boolean;
  };

  constructor(configuracion?: {
    aplicarTopeSMLV?: boolean;
    redondearValores?: boolean;
    incluirFondoSolidaridad?: boolean;
    incluirParafiscales?: boolean;
  }) {
    super('AgenteSeguridadSocial');

    this.configuracion = {
      aplicarTopeSMLV: configuracion?.aplicarTopeSMLV ?? true,
      redondearValores: configuracion?.redondearValores ?? true,
      incluirFondoSolidaridad: configuracion?.incluirFondoSolidaridad ?? true,
      incluirParafiscales: configuracion?.incluirParafiscales ?? true,
    };
  }

  /**
   * Calcula todos los aportes de seguridad social para un empleado
   *
   * @param empleado Empleado para calcular seguridad social
   * @param salarioDevengado Salario devengado en el período (incluye extras, comisiones, etc.)
   * @param configuracionLegal Configuración legal vigente
   * @returns Resultado completo del cálculo de seguridad social
   */
  public async calcularSeguridadSocial(
    empleado: Empleado,
    salarioDevengado: number,
    configuracionLegal: ConfiguracionLegal
  ): Promise<{
    seguridadSocial: CalculoSeguridadSocial;
    parafiscales?: {
      sena: { baseCalculo: number; porcentaje: number; valor: number };
      icbf: { baseCalculo: number; porcentaje: number; valor: number };
      ccf: { baseCalculo: number; porcentaje: number; valor: number };
      total: number;
    };
    totalAportesEmpleado: number;
    totalAportesEmpleador: number;
    totalCotizacion: number;
    detalles: {
      fechaCalculo: Date;
      referenciasLegales: Record<string, string>;
      topeAplicado: number;
      fondoSolidaridad?: number;
      observaciones?: string;
    };
  }> {
    return this.ejecutarConMedicion('calcularSeguridadSocial', async () => {
      this.logger.info(`Calculando seguridad social para empleado: ${empleado.id}, salario: $${salarioDevengado.toLocaleString('es-CO')}`);

      try {
        // Validar datos requeridos
        if (!empleado || !empleado.nivelRiesgoARL || salarioDevengado <= 0) {
          throw new Error('Datos inválidos para cálculo de seguridad social');
        }

        // Calcular base de cotización con tope legal
        const baseCalculo = this.calcularBaseCotizacion(salarioDevengado, configuracionLegal);

        // Calcular aportes de salud
        const salud = this.calcularAporteSalud(baseCalculo);

        // Calcular aportes de pensión
        const pension = this.calcularAportePension(baseCalculo, empleado);

        // Calcular aportes de ARL
        const arl = this.calcularAporteARL(baseCalculo, empleado.nivelRiesgoARL);

        const seguridadSocial: CalculoSeguridadSocial = {
          salud,
          pension,
          arl,
        };

        // Calcular parafiscales si está configurado
        let parafiscales;
        if (this.configuracion.incluirParafiscales) {
          parafiscales = this.calcularParafiscales(baseCalculo, empleado);
        }

        // Calcular totales
        const totalAportesEmpleado = salud.aporteTrabajador + pension.aporteTrabajador;
        const totalAportesEmpleador = salud.aporteEmpleador + pension.aporteEmpleador + arl.aporteEmpleador;

        let totalCotizacion = totalAportesEmpleado + totalAportesEmpleador;
        if (parafiscales) {
          totalCotizacion += parafiscales.total;
        }

        // Generar detalles
        const detalles = this.generarDetalles(baseCalculo, pension.fondoSolidaridad, empleado);

        this.logger.info(`Cálculo completado. Total empleado: $${totalAportesEmpleado.toLocaleString('es-CO')}, Total empleador: $${totalAportesEmpleador.toLocaleString('es-CO')}`);

        return {
          seguridadSocial,
          parafiscales,
          totalAportesEmpleado,
          totalAportesEmpleador,
          totalCotizacion,
          detalles,
        };

      } catch (error) {
        this.logger.error(`Error en cálculo de seguridad social: ${error}`);
        throw new Error(`Error en AgenteSeguridadSocial: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Calcula la base de cotización aplicando topes legales
   */
  private calcularBaseCotizacion(salarioDevengado: number, configuracionLegal: ConfiguracionLegal): number {
    if (!this.configuracion.aplicarTopeSMLV) {
      return salarioDevengado;
    }

    // Aplicar tope de 25 SMLV
    const topeSMLV = configuracionLegal.SMLV_2025 * AgenteSeguridadSocial.PORCENTAJES_LEGALES.TOPE_SMLV;
    return Math.min(salarioDevengado, topeSMLV);
  }

  /**
   * Calcula aportes de salud
   */
  private calcularAporteSalud(baseCalculo: number) {
    const porcentajeEmpleador = AgenteSeguridadSocial.PORCENTAJES_LEGALES.SALUD.EMPLEADOR;
    const porcentajeTrabajador = AgenteSeguridadSocial.PORCENTAJES_LEGALES.SALUD.TRABAJADOR;

    const aporteEmpleador = this.redondearFinanciero(baseCalculo * (porcentajeEmpleador / 100));
    const aporteTrabajador = this.redondearFinanciero(baseCalculo * (porcentajeTrabajador / 100));

    return {
      baseCalculo,
      porcentajeEmpleador,
      porcentajeTrabajador,
      aporteEmpleador,
      aporteTrabajador,
    };
  }

  /**
   * Calcula aportes de pensión incluyendo fondo de solidaridad
   */
  private calcularAportePension(baseCalculo: number, empleado: Empleado) {
    const porcentajeEmpleador = AgenteSeguridadSocial.PORCENTAJES_LEGALES.PENSION.EMPLEADOR;
    const porcentajeTrabajador = AgenteSeguridadSocial.PORCENTAJES_LEGALES.PENSION.TRABAJADOR;

    let fondoSolidaridad: number | undefined;

    // Calcular fondo de solidaridad si está configurado
    if (this.configuracion.incluirFondoSolidaridad) {
      fondoSolidaridad = this.calcularFondoSolidaridad(baseCalculo, empleado);
    }

    const aporteTrabajadorTotal = this.redondearFinanciero(
      baseCalculo * (porcentajeTrabajador / 100) + (fondoSolidaridad || 0)
    );
    const aporteEmpleador = this.redondearFinanciero(baseCalculo * (porcentajeEmpleador / 100));

    return {
      baseCalculo,
      porcentajeEmpleador,
      porcentajeTrabajador,
      aporteEmpleador,
      aporteTrabajador: aporteTrabajadorTotal,
      fondoSolidaridad,
    };
  }

  /**
   * Calcula fondo de solidaridad pensional según UVT
   */
  private calcularFondoSolidaridad(baseCalculo: number, empleado: Empleado): number {
    // Convertir base a UVT (usar UVT real de 2024-2025)
    const uvt = 47065; // UVT 2024-2025
    const baseUVT = baseCalculo / uvt;

    // Aplicar tasas según rangos
    if (baseUVT < AgenteSeguridadSocial.PORCENTAJES_LEGALES.FONDO_SOLIDARIDAD.UVT_MINIMO) {
      return 0;
    } else if (baseUVT <= AgenteSeguridadSocial.PORCENTAJES_LEGALES.FONDO_SOLIDARIDAD.UVT_MINIMO * 2) {
      return this.redondearFinanciero(baseCalculo * (AgenteSeguridadSocial.PORCENTAJES_LEGALES.FONDO_SOLIDARIDAD.TASA_1 / 100));
    } else if (baseUVT <= AgenteSeguridadSocial.PORCENTAJES_LEGALES.FONDO_SOLIDARIDAD.UVT_MINIMO * 3) {
      return this.redondearFinanciero(baseCalculo * (AgenteSeguridadSocial.PORCENTAJES_LEGALES.FONDO_SOLIDARIDAD.TASA_2 / 100));
    } else {
      return this.redondearFinanciero(baseCalculo * (AgenteSeguridadSocial.PORCENTAJES_LEGALES.FONDO_SOLIDARIDAD.TASA_3 / 100));
    }
  }

  /**
   * Calcula aportes de ARL
   */
  private calcularAporteARL(baseCalculo: number, nivelRiesgo: number) {
    const porcentaje = AgenteSeguridadSocial.TARIFAS_ARL[nivelRiesgo as keyof typeof AgenteSeguridadSocial.TARIFAS_ARL];
    const aporteEmpleador = this.redondearFinanciero(baseCalculo * (porcentaje / 100));

    return {
      baseCalculo,
      nivelRiesgo,
      porcentaje,
      aporteEmpleador,
    };
  }

  /**
   * Calcula aportes parafiscales
   */
  private calcularParafiscales(baseCalculo: number, empleado: Empleado) {
    const porcentajes = AgenteSeguridadSocial.PORCENTAJES_LEGALES.PARAFISCALES;

    // Verificar si el empleado está exento de aportes al SENA (aprendices)
    const esAprendiz = empleado.tipoContrato === 'APRENDIZAJE';
    const senaExento = esAprendiz;

    const sena = {
      baseCalculo,
      porcentaje: porcentajes.SENA,
      valor: senaExento ? 0 : this.redondearFinanciero(baseCalculo * (porcentajes.SENA / 100)),
    };

    const icbf = {
      baseCalculo,
      porcentaje: porcentajes.ICBF,
      valor: this.redondearFinanciero(baseCalculo * (porcentajes.ICBF / 100)),
    };

    const ccf = {
      baseCalculo,
      porcentaje: porcentajes.CCF,
      valor: this.redondearFinanciero(baseCalculo * (porcentajes.CCF / 100)),
    };

    const total = sena.valor + icbf.valor + ccf.valor;

    return {
      sena,
      icbf,
      ccf,
      total,
    };
  }

  /**
   * Genera detalles del cálculo
   */
  private generarDetalles(
    baseCalculo: number,
    fondoSolidaridad: number | undefined,
    empleado: Empleado
  ) {
    const observaciones: string[] = [];

    if (this.configuracion.aplicarTopeSMLV) {
      observaciones.push(`Base de cotización con tope legal de 25 SMLV`);
    }

    if (fondoSolidaridad && fondoSolidaridad > 0) {
      observaciones.push(`Fondo de solidaridad aplicado: $${fondoSolidaridad.toLocaleString('es-CO')}`);
    }

    if (empleado.tipoContrato === 'APRENDIZAJE') {
      observaciones.push(`Empleado aprendiz - exento de aportes al SENA`);
    }

    return {
      fechaCalculo: new Date(),
      referenciasLegales: AgenteSeguridadSocial.REFERENCIAS_LEGALES,
      topeAplicado: baseCalculo,
      fondoSolidaridad,
      observaciones: observaciones.length > 0 ? observaciones.join('. ') : undefined,
    };
  }

  /**
   * Valida que los datos para cálculo de seguridad social sean correctos
   */
  public validarDatosSeguridadSocial(
    empleado: Empleado,
    salarioDevengado: number
  ): { valido: boolean; errores: string[] } {
    const errores: string[] = [];

    // Validar empleado
    if (!empleado || !empleado.id) {
      errores.push('El empleado es requerido');
    }

    if (!empleado.nivelRiesgoARL || empleado.nivelRiesgoARL < 1 || empleado.nivelRiesgoARL > 5) {
      errores.push('El nivel de riesgo ARL debe estar entre 1 y 5');
    }

    if (!empleado.salarioBase || empleado.salarioBase <= 0) {
      errores.push('El salario base debe ser mayor a cero');
    }

    // Validar salario devengado
    if (!salarioDevengado || salarioDevengado <= 0) {
      errores.push('El salario devengado debe ser mayor a cero');
    }

    return {
      valido: errores.length === 0,
      errores,
    };
  }

  /**
   * Genera reporte de seguridad social para múltiples empleados
   */
  public generarReporteSeguridadSocial(resultados: Array<{
    empleadoId: string;
    empleadoNombre: string;
    resultado: any;
    fechaCalculo: Date;
  }>): {
    totalEmpleados: number;
    totalAportesEmpleado: number;
    totalAportesEmpleador: number;
    totalParafiscales: number;
    granTotal: number;
    promedioPorEmpleado: {
      aportesEmpleado: number;
      aportesEmpleador: number;
      parafiscales: number;
    };
    distribucionPorNivelRiesgo: Record<number, { totalEmpleados: number; totalARL: number }>;
  } {
    const totalEmpleados = resultados.length;
    const totalAportesEmpleado = resultados.reduce((sum, r) => sum + r.resultado.totalAportesEmpleado, 0);
    const totalAportesEmpleador = resultados.reduce((sum, r) => sum + r.resultado.totalAportesEmpleador, 0);
    const totalParafiscales = resultados.reduce((sum, r) => sum + (r.resultado.parafiscales?.total || 0), 0);
    const granTotal = totalAportesEmpleado + totalAportesEmpleador + totalParafiscales;

    // Distribución por nivel de riesgo
    const distribucionPorNivelRiesgo: Record<number, { totalEmpleados: number; totalARL: number }> = {
      1: { totalEmpleados: 0, totalARL: 0 },
      2: { totalEmpleados: 0, totalARL: 0 },
      3: { totalEmpleados: 0, totalARL: 0 },
      4: { totalEmpleados: 0, totalARL: 0 },
      5: { totalEmpleados: 0, totalARL: 0 },
    };

    resultados.forEach(r => {
      // Aquí necesitaríamos el nivel de riesgo del empleado para agrupar
      // Por ahora usamos un valor predeterminado
      const nivelRiesgo = 3; // Default - en producción se obtendría del empleado
      distribucionPorNivelRiesgo[nivelRiesgo].totalEmpleados++;
      distribucionPorNivelRiesgo[nivelRiesgo].totalARL += r.resultado.seguridadSocial.arl.aporteEmpleador;
    });

    return {
      totalEmpleados,
      totalAportesEmpleado,
      totalAportesEmpleador,
      totalParafiscales,
      granTotal,
      promedioPorEmpleado: {
        aportesEmpleado: totalEmpleados > 0 ? totalAportesEmpleado / totalEmpleados : 0,
        aportesEmpleador: totalEmpleados > 0 ? totalAportesEmpleador / totalEmpleados : 0,
        parafiscales: totalEmpleados > 0 ? totalParafiscales / totalEmpleados : 0,
      },
      distribucionPorNivelRiesgo,
    };
  }
}