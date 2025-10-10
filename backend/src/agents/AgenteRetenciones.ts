import { AgenteCalculo } from './AgenteCalculo';
import {
  Empleado,
  ConfiguracionLegal,
  CalculoRetencion
} from '../types/nomina.types';

/**
 * Agente de IA especializado en el cálculo de retenciones en la fuente colombianas
 *
 * Funcionalidades:
 * - Cálculo de retención en la fuente por tabla de UVT
 * - Manejo de deducciones (dependientes, salud, intereses de vivienda)
 * - Aplicación de topes y mínimos legales
 * - Procesamiento de rentas exentas
 * - Cálculo de retefuente por servicios
 * - Manejo de diferentes tipos de ingresos
 *
 * @class AgenteRetenciones
 * @extends AgenteCalculo
 * @version 1.0.0
 */
export class AgenteRetenciones extends AgenteCalculo {
  /**
   * Tabla de retención en la fuente 2024-2025 (Artículo 383 E.T.)
   */
  private static readonly TABLA_RETENCION_UVT = [
    { desde: 0, hasta: 95, porcentaje: 0, uvtRestar: 0 },
    { desde: 95, hasta: 150, porcentaje: 19, uvtRestar: 15 },
    { desde: 150, hasta: 360, porcentaje: 28, uvtRestar: 37 },
    { desde: 360, hasta: 640, porcentaje: 33, uvtRestar: 73 },
    { desde: 640, hasta: 945, porcentaje: 35, uvtRestar: 101 },
    { desde: 945, hasta: 2300, porcentaje: 37, uvtRestar: 125 },
    { desde: 2300, hasta: Infinity, porcentaje: 39, uvtRestar: 179 },
  ];

  /**
   * Topes y valores legales para deducciones 2024-2025
   */
  private static readonly TOPES_LEGALES = {
    DEPENDIENTE: { porcentaje: 10, maximoUVT: 32 }, // 10% de ingresos, máximo 32 UVT
    SALUD: { porcentaje: 100, maximoUVT: 0 }, // 100% de pagos, sin tope
    INTERESES_VIVIENDA: { porcentaje: 100, maximoUVT: 100 }, // 100% de intereses, máximo 100 UVT
    RENTA_EXENTA: { maximoUVT: 240 }, // Máximo 240 UVT por año
    UVT_MINIMO_RETENCION: 95, // Mínimo 95 UVT para aplicar retención
    PORCENTAJE_MINIMO: 25, // Mínimo 25% de rentas exentas
  };

  /**
   * Porcentajes de retención para servicios y honorarios
   */
  private static readonly RETENCION_SERVICIOS = {
    SERVICIOS_NATURALES: 11, // 11% para personas naturales
    SERVICIOS_JURIDICAS: 4, // 4% para personas jurídicas
    HONORARIOS: 10, // 10% para honorarios
    COMISIONES: 10, // 10% para comisiones
  };

  /**
   * Referencias legales para cálculos de retenciones
   */
  private static readonly REFERENCIAS_LEGALES = {
    RETENCION_FUENTE: 'Estatuto Tributario - Artículos 383, 384, 405',
    DEDUCCIONES: 'Estatuto Tributario - Artículo 387: Deducciones',
    RENTAS_EXENTAS: 'Estatuto Tributario - Artículo 206: Rentas exentas',
    SERVICIOS: 'Decreto 4505 de 2023: Retención servicios y honorarios',
    TOPE_UVT: 'Resolución 000045 de 2024: UVT 2024',
  };

  /**
   * Configuración de cálculo de retenciones
   */
  private configuracion: {
    aplicarTopeUVT: boolean;
    redondearValores: boolean;
    incluirRentasExentas: boolean;
    permitirRetencionCero: boolean;
  };

  constructor(configuracion?: {
    aplicarTopeUVT?: boolean;
    redondearValores?: boolean;
    incluirRentasExentas?: boolean;
    permitirRetencionCero?: boolean;
  }) {
    super('AgenteRetenciones');

    this.configuracion = {
      aplicarTopeUVT: configuracion?.aplicarTopeUVT ?? true,
      redondearValores: configuracion?.redondearValores ?? true,
      incluirRentasExentas: configuracion?.incluirRentasExentas ?? true,
      permitirRetencionCero: configuracion?.permitirRetencionCero ?? true,
    };
  }

  /**
   * Calcula retención en la fuente para un empleado
   *
   * @param empleado Empleado para calcular retención
   * @param ingresosTotales Ingresos gravables del período
   * @param deducciones Detalle de deducciones aplicables
   * @param rentasExentas Rentas exentas del período
   * @param configuracionLegal Configuración legal vigente
   * @returns Resultado completo del cálculo de retención
   */
  public async calcularRetencionFuente(
    empleado: Empleado,
    ingresosTotales: number,
    deducciones: {
      dependientes?: number;
      pagosSalud?: number;
      interesesVivienda?: number;
      otros?: number;
    },
    rentasExentas: number,
    configuracionLegal: ConfiguracionLegal
  ): Promise<CalculoRetencion> {
    return this.ejecutarConMedicion('calcularRetencionFuente', async () => {
      this.logger.info(`Calculando retención para empleado: ${empleado.id}, ingresos: $${ingresosTotales.toLocaleString('es-CO')}`);

      try {
        // Validar datos requeridos
        if (!empleado || ingresosTotales <= 0) {
          throw new Error('Datos inválidos para cálculo de retención');
        }

        // Calcular base gravable
        const baseGravable = this.calcularBaseGravable(
          ingresosTotales,
          rentasExentas,
          this.configuracion.incluirRentasExentas
        );

        // Convertir a UVT
        const uvtBase = baseGravable / configuracionLegal.UVT_2024_2025;

        // Verificar si aplica retención por mínimo UVT
        if (uvtBase < AgenteRetenciones.TOPES_LEGALES.UVT_MINIMO_RETENCION && !this.configuracion.permitirRetencionCero) {
          return this.generarRetencionCero(baseGravable, uvtBase);
        }

        // Calcular deducciones
        const deduccionesCalculadas = this.calcularDeducciones(
          ingresosTotales,
          deducciones,
          configuracionLegal.UVT_2024_2025
        );

        // Aplicar deducciones a la base
        const baseGravableConDeducciones = Math.max(0, baseGravable - deduccionesCalculadas.total);
        const uvtConDeducciones = baseGravableConDeducciones / configuracionLegal.UVT_2024_2025;

        // Calcular retención según tabla UVT
        const retencionCalculada = this.calcularRetencionTablaUVT(
          uvtConDeducciones,
          configuracionLegal.UVT_2024_2025
        );

        // Aplicar retención mínima del 25% solo si está por encima del mínimo UVT
        const retencionFinal = uvtConDeducciones >= AgenteRetenciones.TOPES_LEGALES.UVT_MINIMO_RETENCION
          ? this.aplicarRetencionMinima(retencionCalculada, ingresosTotales, rentasExentas)
          : retencionCalculada;

        const resultado: CalculoRetencion = {
          baseCalculo: baseGravable,
          uvtBase: Math.round(uvtBase * 100) / 100,
          rangoUVT: this.obtenerRangoUVT(uvtConDeducciones),
          retencionCalculada: retencionFinal,
          deducciones: deduccionesCalculadas,
          retencionFinal,
        };

        this.logger.info(`Retención calculada: $${retencionFinal.toLocaleString('es-CO')} (${uvtConDeducciones.toFixed(2)} UVT)`);
        return resultado;

      } catch (error) {
        this.logger.error(`Error en cálculo de retención: ${error}`);
        throw new Error(`Error en AgenteRetenciones: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Calcula retención para servicios y honorarios
   */
  public async calcularRetencionServicios(
    tipoServicio: 'servicios_naturales' | 'servicios_juridicos' | 'honorarios' | 'comisiones',
    valorServicio: number,
    esGranContribuyente: boolean = false
  ): Promise<{
    valorServicio: number;
    porcentajeRetencion: number;
    valorRetencion: number;
    valorNeto: number;
    tipoServicio: string;
    detalles: {
      fechaCalculo: Date;
      referenciasLegales: Record<string, string>;
      esGranContribuyente: boolean;
    };
  }> {
    return this.ejecutarConMedicion('calcularRetencionServicios', async () => {
      this.logger.info(`Calculando retención para ${tipoServicio}: $${valorServicio.toLocaleString('es-CO')}`);

      try {
        if (valorServicio <= 0) {
          throw new Error('El valor del servicio debe ser mayor a cero');
        }

        // Obtener porcentaje según tipo de servicio
        let porcentajeRetencion: number;
        switch (tipoServicio) {
          case 'servicios_naturales':
            porcentajeRetencion = AgenteRetenciones.RETENCION_SERVICIOS.SERVICIOS_NATURALES;
            break;
          case 'servicios_juridicos':
            porcentajeRetencion = AgenteRetenciones.RETENCION_SERVICIOS.SERVICIOS_JURIDICAS;
            break;
          case 'honorarios':
            porcentajeRetencion = AgenteRetenciones.RETENCION_SERVICIOS.HONORARIOS;
            break;
          case 'comisiones':
            porcentajeRetencion = AgenteRetenciones.RETENCION_SERVICIOS.COMISIONES;
            break;
          default:
            throw new Error(`Tipo de servicio no válido: ${tipoServicio}`);
        }

        // Ajustar porcentaje para gran contribuyente
        if (esGranContribuyente && tipoServicio === 'servicios_juridicos') {
          porcentajeRetencion = 6; // 6% para gran contribuyente
        }

        const valorRetencion = this.redondearFinanciero(valorServicio * (porcentajeRetencion / 100));
        const valorNeto = valorServicio - valorRetencion;

        return {
          valorServicio,
          porcentajeRetencion,
          valorRetencion,
          valorNeto,
          tipoServicio,
          detalles: {
            fechaCalculo: new Date(),
            referenciasLegales: AgenteRetenciones.REFERENCIAS_LEGALES,
            esGranContribuyente,
          },
        };

      } catch (error) {
        this.logger.error(`Error en cálculo de retención de servicios: ${error}`);
        throw new Error(`Error en AgenteRetenciones: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Calcula base gravable aplicando rentas exentas
   */
  private calcularBaseGravable(ingresosTotales: number, rentasExentas: number, incluirRentasExentas: boolean): number {
    if (!incluirRentasExentas) {
      return ingresosTotales;
    }

    // Aplicar tope máximo de rentas exentas (240 UVT)
    const topeExentas = this.configuracion.aplicarTopeUVT
      ? AgenteRetenciones.TOPES_LEGALES.RENTA_EXENTA.maximoUVT * 47065
      : Infinity;

    const rentasExentasAplicables = Math.min(rentasExentas, topeExentas);

    // Aplicar mínimo del 25% de rentas exentas solo si hay rentas exentas reales
    const rentasExentasFinales = rentasExentas > 0
      ? Math.max(rentasExentasAplicables, ingresosTotales * (AgenteRetenciones.TOPES_LEGALES.PORCENTAJE_MINIMO / 100))
      : rentasExentasAplicables;

    return Math.max(0, ingresosTotales - rentasExentasFinales);
  }

  /**
   * Calcula deducciones aplicables
   */
  private calcularDeducciones(
    ingresosTotales: number,
    deducciones: {
      dependientes?: number;
      pagosSalud?: number;
      interesesVivienda?: number;
      otros?: number;
    },
    uvt: number
  ) {
    const deduccionesCalculadas = {
      dependientes: 0,
      salud: 0,
      interesesVivienda: 0,
      otros: 0,
      total: 0,
    };

    // Deducción por dependientes (10% de ingresos, máximo 32 UVT)
    if (deducciones.dependientes && deducciones.dependientes > 0) {
      const topeDependientes = AgenteRetenciones.TOPES_LEGALES.DEPENDIENTE.maximoUVT * uvt;
      const maximoDependientes = ingresosTotales * (AgenteRetenciones.TOPES_LEGALES.DEPENDIENTE.porcentaje / 100);
      deduccionesCalculadas.dependientes = Math.min(
        deducciones.dependientes,
        Math.min(topeDependientes, maximoDependientes)
      );
    }

    // Deducción por pagos de salud (100% sin tope)
    if (deducciones.pagosSalud && deducciones.pagosSalud > 0) {
      deduccionesCalculadas.salud = deducciones.pagosSalud;
    }

    // Deducción por intereses de vivienda (100%, máximo 100 UVT)
    if (deducciones.interesesVivienda && deducciones.interesesVivienda > 0) {
      const topeIntereses = AgenteRetenciones.TOPES_LEGALES.INTERESES_VIVIENDA.maximoUVT * uvt;
      deduccionesCalculadas.interesesVivienda = Math.min(deducciones.interesesVivienda, topeIntereses);
    }

    // Otras deducciones
    if (deducciones.otros && deducciones.otros > 0) {
      deduccionesCalculadas.otros = deducciones.otros;
    }

    deduccionesCalculadas.total = this.redondearFinanciero(
      deduccionesCalculadas.dependientes +
      deduccionesCalculadas.salud +
      deduccionesCalculadas.interesesVivienda +
      deduccionesCalculadas.otros
    );

    return deduccionesCalculadas;
  }

  /**
   * Calcula retención según tabla UVT
   */
  private calcularRetencionTablaUVT(uvtGravable: number, valorUVT: number): number {
    if (uvtGravable <= 0) {
      return 0;
    }

    const rango = AgenteRetenciones.TABLA_RETENCION_UVT.find(range =>
      uvtGravable > range.desde && uvtGravable <= range.hasta
    );

    if (!rango) {
      return 0;
    }

    const retencionUVT = (uvtGravable * rango.porcentaje / 100) - rango.uvtRestar;
    const retencionPesos = retencionUVT * valorUVT;

    return this.configuracion.redondearValores ? this.redondearFinanciero(Math.max(0, retencionPesos)) : Math.max(0, retencionPesos);
  }

  /**
   * Obtiene el rango UVT aplicable
   */
  private obtenerRangoUVT(uvtGravable: number): { desde: number; hasta: number; porcentaje: number; uvtRestar: number } {
    return AgenteRetenciones.TABLA_RETENCION_UVT.find(rango =>
      uvtGravable > rango.desde && uvtGravable <= rango.hasta
    ) || AgenteRetenciones.TABLA_RETENCION_UVT[0];
  }

  /**
   * Aplica retención mínima del 25%
   */
  private aplicarRetencionMinima(retencionCalculada: number, ingresosTotales: number, rentasExentas: number): number {
    // La retención mínima es el 25% de la diferencia entre ingresos totales y rentas exentas
    const baseMinima = Math.max(0, ingresosTotales - rentasExentas);
    const retencionMinima = baseMinima * 0.25;

    return Math.max(retencionCalculada, retencionMinima);
  }

  /**
   * Genera resultado con retención cero
   */
  private generarRetencionCero(baseGravable: number, uvtBase: number): CalculoRetencion {
    return {
      baseCalculo: baseGravable,
      uvtBase: Math.round(uvtBase * 100) / 100,
      rangoUVT: AgenteRetenciones.TABLA_RETENCION_UVT[0],
      retencionCalculada: 0,
      deducciones: {
        dependientes: 0,
        salud: 0,
        interesesVivienda: 0,
        otros: 0,
        total: 0,
      },
      retencionFinal: 0,
    };
  }

  /**
   * Valida que los datos para cálculo de retención sean correctos
   */
  public validarDatosRetencion(
    empleado: Empleado,
    ingresosTotales: number,
    rentasExentas: number
  ): { valido: boolean; errores: string[] } {
    const errores: string[] = [];

    // Validar empleado
    if (!empleado || !empleado.id) {
      errores.push('El empleado es requerido');
    }

    if (!empleado.salarioBase || empleado.salarioBase <= 0) {
      errores.push('El salario base debe ser mayor a cero');
    }

    // Validar ingresos
    if (!ingresosTotales || ingresosTotales <= 0) {
      errores.push('Los ingresos totales deben ser mayores a cero');
    }

    // Validar rentas exentas
    if (rentasExentas < 0) {
      errores.push('Las rentas exentas no pueden ser negativas');
    }

    // Validar que rentas exentas no excedan ingresos totales
    if (rentasExentas > ingresosTotales) {
      errores.push('Las rentas exentas no pueden exceder los ingresos totales');
    }

    return {
      valido: errores.length === 0,
      errores,
    };
  }

  /**
   * Genera reporte de retenciones para múltiples empleados
   */
  public generarReporteRetenciones(resultados: Array<{
    empleadoId: string;
    empleadoNombre: string;
    resultado: CalculoRetencion;
    fechaCalculo: Date;
  }>): {
    totalEmpleados: number;
    totalIngresos: number;
    totalRetenciones: number;
    promedioRetencionPorEmpleado: number;
    distribucionPorRangoUVT: Record<string, { totalEmpleados: number; totalRetencion: number }>;
    empleadosMayorRetencion: Array<{ empleadoId: string; empleadoNombre: string; retencion: number }>;
  } {
    const totalEmpleados = resultados.length;
    const totalIngresos = resultados.reduce((sum, r) => sum + r.resultado.baseCalculo, 0);
    const totalRetenciones = resultados.reduce((sum, r) => sum + r.resultado.retencionFinal, 0);

    // Distribución por rango UVT
    const distribucionPorRangoUVT: Record<string, { totalEmpleados: number; totalRetencion: number }> = {};

    resultados.forEach(r => {
      const rango = `${r.resultado.rangoUVT.desde}-${r.resultado.rangoUVT.hasta === Infinity ? '∞' : r.resultado.rangoUVT.hasta} UVT`;
      if (!distribucionPorRangoUVT[rango]) {
        distribucionPorRangoUVT[rango] = { totalEmpleados: 0, totalRetencion: 0 };
      }
      distribucionPorRangoUVT[rango].totalEmpleados++;
      distribucionPorRangoUVT[rango].totalRetencion += r.resultado.retencionFinal;
    });

    // Empleados con mayores retenciones
    const empleadosMayorRetencion = resultados
      .map(r => ({
        empleadoId: r.empleadoId,
        empleadoNombre: r.empleadoNombre,
        retencion: r.resultado.retencionFinal
      }))
      .sort((a, b) => b.retencion - a.retencion)
      .slice(0, 10);

    return {
      totalEmpleados,
      totalIngresos,
      totalRetenciones,
      promedioRetencionPorEmpleado: totalEmpleados > 0 ? totalRetenciones / totalEmpleados : 0,
      distribucionPorRangoUVT,
      empleadosMayorRetencion,
    };
  }
}