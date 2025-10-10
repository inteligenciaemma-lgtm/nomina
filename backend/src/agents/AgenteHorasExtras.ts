import { AgenteCalculo } from './AgenteCalculo';
import {
  Empleado,
  CalculoHorasExtras,
  ConfiguracionLegal,
  TipoHoraExtra,
  RegistroHorasExtras,
  ConfiguracionHorasExtras,
  ResultadoCalculoHorasExtras
} from '../types/nomina.types';


/**
 * Agente de IA especializado en el cálculo dinámico de horas extras
 *
 * Funcionalidades:
 * - Cálculo de horas extras diurnas, nocturnas, dominicales y dominicales nocturnas
 * - Validación de límites legales (Código Sustantivo del Trabajo)
 * - Detección automática de tipo de hora según horario
 * - Aplicación de recargos según legislación colombiana
 * - Control de límites diarios, mensuales y anuales
 *
 * @class AgenteHorasExtras
 * @extends AgenteCalculo
 * @version 1.0.0
 */
export class AgenteHorasExtras extends AgenteCalculo {
  /**
   * Configuración predeterminada de límites legales según legislación colombiana
   */
  private static readonly LÍMITES_LEGALES = {
    LIMITE_DIARIO: 4, // Máximo 4 horas extras por día
    LIMITE_MENSUAL: 48, // Máximo 48 horas extras por mes
    LIMITE_ANUAL: 288, // Máximo 288 horas extras por año
  };

  /**
   * Porcentajes de recargo según tipo de hora extra (Código Sustantivo del Trabajo)
   */
  private static readonly PORCENTAJES_RECARCO = {
    [TipoHoraExtra.DIURNA]: 25, // 25% recargo
    [TipoHoraExtra.NOCTURNA]: 75, // 75% recargo
    [TipoHoraExtra.DOMINICAL]: 100, // 100% recargo
    [TipoHoraExtra.DOMINICAL_NOCTURNA]: 150, // 150% recargo
  };

  /**
   * Referencias legales para cálculos de horas extras
   */
  private static readonly REFERENCIAS_LEGALES = {
    CST_ART_161: 'Código Sustantivo del Trabajo - Artículo 161: Trabajo suplementario o de horas extras',
    CST_ART_162: 'Código Sustantivo del Trabajo - Artículo 162: Trabajo nocturno',
    CST_ART_163: 'Código Sustantivo del Trabajo - Artículo 163: Trabajo en dominicales y festivos',
    CST_ART_164: 'Código Sustantivo del Trabajo - Artículo 164: Prohibición del trabajo extraordinario de menores',
    LEY_50_1990: 'Ley 50 de 1990: Modificaciones al régimen de horas extras',
    DECRETO_2351_1965: 'Decreto Ley 2351 de 1965: Reglamentación trabajo suplementario'
  };

  /**
   * Horarios para detección automática de tipo de hora
   */
  private static readonly HORARIOS = {
    DIURNO: { inicio: 6, fin: 21 }, // 6:00 AM - 9:00 PM
    NOCTURNO: { inicio: 21, fin: 6 }, // 9:00 PM - 6:00 AM
  };

  private configuracion: ConfiguracionHorasExtras;
  private acumuladosMensuales: Map<string, number> = new Map();
  private acumuladosAnuales: Map<string, number> = new Map();

  constructor(configuracion?: Partial<ConfiguracionHorasExtras>) {
    super('AgenteHorasExtras');

    this.configuracion = {
      limiteDiario: configuracion?.limiteDiario ?? AgenteHorasExtras.LÍMITES_LEGALES.LIMITE_DIARIO,
      limiteMensual: configuracion?.limiteMensual ?? AgenteHorasExtras.LÍMITES_LEGALES.LIMITE_MENSUAL,
      limiteAnual: configuracion?.limiteAnual ?? AgenteHorasExtras.LÍMITES_LEGALES.LIMITE_ANUAL,
      porcentajes: configuracion?.porcentajes ?? AgenteHorasExtras.PORCENTAJES_RECARCO,
      validarLimites: configuracion?.validarLimites ?? true,
      requerirAprobacion: configuracion?.requerirAprobacion ?? true,
    };
  }

  /**
   * Calcula horas extras para un empleado en un período específico
   *
   * @param empleado Empleado para calcular horas extras
   * @param registros Registros de horas extras del período
   * @param periodo Fechas de inicio y fin del período
   * @param configuracionLegal Configuración legal vigente
   * @returns Resultado completo del cálculo
   */
  public async calcularHorasExtras(
    empleado: Empleado,
    registros: RegistroHorasExtras[],
    periodo: { fechaInicio: Date; fechaFin: Date },
    configuracionLegal: ConfiguracionLegal
  ): Promise<ResultadoCalculoHorasExtras> {
    return this.ejecutarConMedicion('calcularHorasExtras', async () => {
      this.logger.info(`Calculando horas extras para empleado: ${empleado.id}`);

      try {
        // Validar datos requeridos
        if (!registros || registros.length === 0) {
          this.logger.info('No hay registros de horas extras para procesar, retornando cero');
          return {
            empleadoId: empleado.id,
            periodo,
            salarioBase: this.calcularSalarioBase(empleado),
            valorHoraOrdinaria: 0,
            horasExtras: {
              [TipoHoraExtra.DIURNA]: { cantidad: 0, valorUnitario: 0, valorTotal: 0, porcentajeRecargo: 0 },
              [TipoHoraExtra.NOCTURNA]: { cantidad: 0, valorUnitario: 0, valorTotal: 0, porcentajeRecargo: 0 },
              [TipoHoraExtra.DOMINICAL]: { cantidad: 0, valorUnitario: 0, valorTotal: 0, porcentajeRecargo: 0 },
              [TipoHoraExtra.DOMINICAL_NOCTURNA]: { cantidad: 0, valorUnitario: 0, valorTotal: 0, porcentajeRecargo: 0 },
            },
            totalHorasExtras: 0,
            totalValorHorasExtras: 0,
            limitesAplicados: {
              excedeDiario: false,
              excedeMensual: false,
              excedeAnual: false,
              horasNoProcesadas: 0,
            },
            detalles: {
              fechaCalculo: new Date(),
              referenciasLegales: AgenteHorasExtras.REFERENCIAS_LEGALES,
              registrosProcesados: 0,
              validacionLegal: true,
              observaciones: 'No hay registros de horas extras para procesar',
            },
          };
        }

        // 1. Validar y filtrar registros
        const registrosValidos = this.validarRegistrosHorasExtras(registros, empleado.id, periodo);

        // 2. Agrupar por tipo de hora extra
        const horasPorTipo = this.agruparHorasPorTipo(registrosValidos);

        // 3. Calcular valor hora ordinaria
        const valorHoraOrdinaria = this.calcularValorHoraOrdinaria(empleado.salarioBase);

        // 4. Aplicar límites legales
        const { horasProcesadas, limitesAplicados } = this.aplicarLimitesLegales(
          horasPorTipo,
          empleado.id,
          periodo
        );

        // 5. Calcular valores por tipo
        const calculoPorTipo = this.calcularValoresPorTipo(horasProcesadas, valorHoraOrdinaria);

        // 6. Calcular totales
        const totalHoras = Object.values(calculoPorTipo).reduce((sum, item) => sum + item.cantidad, 0);
        const totalValor = Object.values(calculoPorTipo).reduce((sum, item) => sum + item.valorTotal, 0);

        const resultado: ResultadoCalculoHorasExtras = {
          empleadoId: empleado.id,
          periodo,
          salarioBase: empleado.salarioBase,
          valorHoraOrdinaria,
          horasExtras: calculoPorTipo,
          totalHorasExtras: totalHoras,
          totalValorHorasExtras: totalValor,
          limitesAplicados,
          detalles: {
            fechaCalculo: new Date(),
            referenciasLegales: AgenteHorasExtras.REFERENCIAS_LEGALES,
            registrosProcesados: registrosValidos.length,
            validacionLegal: this.configuracion.validarLimites,
            observaciones: limitesAplicados.horasNoProcesadas > 0
              ? `Se omitieron ${limitesAplicados.horasNoProcesadas} horas por exceder límites legales`
              : undefined
          }
        };

        this.logger.info(`Cálculo completado. Total horas extras: ${totalHoras}, Valor: $${totalValor.toLocaleString('es-CO')}`);
        return resultado;

      } catch (error) {
        this.logger.error(`Error en cálculo de horas extras: ${error}`);
        throw new Error(`Error en AgenteHorasExtras: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Valida y filtra registros de horas extras
   */
  private validarRegistrosHorasExtras(
    registros: RegistroHorasExtras[],
    empleadoId: string,
    periodo: { fechaInicio: Date; fechaFin: Date }
  ): RegistroHorasExtras[] {
    this.validarDatos({ registros, empleadoId, periodo }, ['registros', 'empleadoId', 'periodo']);

    return registros.filter(registro => {
      // Validar que el registro pertenezca al empleado
      if (registro.empleadoId !== empleadoId) {
        this.logger.warn(`Registro ${registro.id} no pertenece al empleado ${empleadoId}`);
        return false;
      }

      // Validar que esté dentro del período
      const fechaRegistro = new Date(registro.fecha);
      if (fechaRegistro < periodo.fechaInicio || fechaRegistro > periodo.fechaFin) {
        this.logger.warn(`Registro ${registro.id} está fuera del período`);
        return false;
      }

      // Validar aprobación si es requerida
      if (this.configuracion.requerirAprobacion && !registro.aprobadoPor) {
        this.logger.warn(`Registro ${registro.id} no tiene aprobación requerida`);
        return false;
      }

      // Validar cantidad positiva
      if (registro.cantidad <= 0) {
        this.logger.warn(`Registro ${registro.id} tiene cantidad inválida: ${registro.cantidad}`);
        return false;
      }

      return true;
    });
  }

  /**
   * Agrupa horas extras por tipo
   */
  private agruparHorasPorTipo(registros: RegistroHorasExtras[]): Map<TipoHoraExtra, number> {
    const agrupado = new Map<TipoHoraExtra, number>();

    // Inicializar todos los tipos en 0
    Object.values(TipoHoraExtra).forEach(tipo => {
      agrupado.set(tipo, 0);
    });

    // Sumar cantidades por tipo
    registros.forEach(registro => {
      const cantidadActual = agrupado.get(registro.tipo) || 0;
      agrupado.set(registro.tipo, cantidadActual + registro.cantidad);
    });

    return agrupado;
  }

  /**
   * Obtiene el salario base del empleado para cálculos
   */
  private calcularSalarioBase(empleado: Empleado): number {
    return empleado.salarioBase;
  }

  /**
   * Calcula el valor de la hora ordinaria según salario base
   */
  private calcularValorHoraOrdinaria(salarioBase: number): number {
    // Fórmula: SalarioBase / 240 horas mensuales (Artículo 163 CST)
    return this.redondearFinanciero(salarioBase / 240);
  }

  /**
   * Aplica límites legales a las horas extras
   */
  private aplicarLimitesLegales(
    horasPorTipo: Map<TipoHoraExtra, number>,
    empleadoId: string,
    periodo: { fechaInicio: Date; fechaFin: Date }
  ): { horasProcesadas: Map<TipoHoraExtra, number>; limitesAplicados: any } {
    if (!this.configuracion.validarLimites) {
      return {
        horasProcesadas: horasPorTipo,
        limitesAplicados: {
          excedeDiario: false,
          excedeMensual: false,
          excedeAnual: false,
          horasNoProcesadas: 0
        }
      };
    }

    const totalHoras = Array.from(horasPorTipo.values()).reduce((sum, cant) => sum + cant, 0);
    let horasNoProcesadas = 0;
    const horasProcesadas = new Map(horasPorTipo);

    // Validar límite diario (simplificado - asumimos máximo por día en el período)
    const diasPeriodo = Math.ceil((periodo.fechaFin.getTime() - periodo.fechaInicio.getTime()) / (1000 * 60 * 60 * 24));
    const limiteDiarioTotal = this.configuracion.limiteDiario * diasPeriodo;

    if (totalHoras > limiteDiarioTotal) {
      const exceso = totalHoras - limiteDiarioTotal;
      horasNoProcesadas += exceso;

      // Reducir proporcionalmente por tipo
      const factorReduccion = limiteDiarioTotal / totalHoras;
      horasPorTipo.forEach((cantidad, tipo) => {
        horasProcesadas.set(tipo, Math.floor(cantidad * factorReduccion));
      });
    }

    // Validar límite mensual
    const mesPeriodo = periodo.fechaInicio.getMonth();
    const anioPeriodo = periodo.fechaInicio.getFullYear();
    const claveMensual = `${empleadoId}-${mesPeriodo}-${anioPeriodo}`;

    const acumuladoMensual = this.acumuladosMensuales.get(claveMensual) || 0;
    const totalMensual = Array.from(horasProcesadas.values()).reduce((sum, cant) => sum + cant, 0);

    if (acumuladoMensual + totalMensual > this.configuracion.limiteMensual) {
      const disponibleMensual = Math.max(0, this.configuracion.limiteMensual - acumuladoMensual);
      const excesoMensual = Math.max(0, totalMensual - disponibleMensual);
      horasNoProcesadas += excesoMensual;

      // Ajustar al límite mensual disponible
      if (totalMensual > disponibleMensual) {
        const factorMensual = disponibleMensual / totalMensual;
        horasProcesadas.forEach((cantidad, tipo) => {
          horasProcesadas.set(tipo, Math.floor(cantidad * factorMensual));
        });
      }
    }

    // Validar límite anual
    const claveAnual = `${empleadoId}-${anioPeriodo}`;
    const acumuladoAnual = this.acumuladosAnuales.get(claveAnual) || 0;
    const totalAnual = Array.from(horasProcesadas.values()).reduce((sum, cant) => sum + cant, 0);

    if (acumuladoAnual + totalAnual > this.configuracion.limiteAnual) {
      const disponibleAnual = Math.max(0, this.configuracion.limiteAnual - acumuladoAnual);
      const excesoAnual = Math.max(0, totalAnual - disponibleAnual);
      horasNoProcesadas += excesoAnual;

      // Ajustar al límite anual disponible
      if (totalAnual > disponibleAnual) {
        const factorAnual = disponibleAnual / totalAnual;
        horasProcesadas.forEach((cantidad, tipo) => {
          horasProcesadas.set(tipo, Math.floor(cantidad * factorAnual));
        });
      }
    }

    return {
      horasProcesadas,
      limitesAplicados: {
        excedeDiario: totalHoras > limiteDiarioTotal,
        excedeMensual: acumuladoMensual + totalMensual > this.configuracion.limiteMensual,
        excedeAnual: acumuladoAnual + totalAnual > this.configuracion.limiteAnual,
        horasNoProcesadas
      }
    };
  }

  /**
   * Calcula valores por tipo de hora extra
   */
  private calcularValoresPorTipo(
    horasProcesadas: Map<TipoHoraExtra, number>,
    valorHoraOrdinaria: number
  ): ResultadoCalculoHorasExtras['horasExtras'] {
    const resultado: ResultadoCalculoHorasExtras['horasExtras'] = {} as any;

    Object.values(TipoHoraExtra).forEach(tipo => {
      const cantidad = horasProcesadas.get(tipo) || 0;
      const porcentajeRecargo = this.configuracion.porcentajes[tipo];
      const valorUnitario = valorHoraOrdinaria * (1 + porcentajeRecargo / 100);
      const valorTotal = this.redondearFinanciero(cantidad * valorUnitario);

      resultado[tipo] = {
        cantidad,
        valorUnitario,
        valorTotal,
        porcentajeRecargo
      };
    });

    return resultado;
  }

  /**
   * Detecta automáticamente el tipo de hora extra según fecha y hora
   */
  public detectarTipoHoraExtra(fecha: Date): TipoHoraExtra {
    const hora = fecha.getHours();
    const diaSemana = fecha.getDay(); // 0 = Domingo
    const esDomingoOFestivo = diaSemana === 0 || this.esFestivo(fecha);

    if (esDomingoOFestivo) {
      if (hora >= 21 || hora < 6) {
        return TipoHoraExtra.DOMINICAL_NOCTURNA;
      }
      return TipoHoraExtra.DOMINICAL;
    } else {
      if (hora >= 21 || hora < 6) {
        return TipoHoraExtra.NOCTURNA;
      }
      return TipoHoraExtra.DIURNA;
    }
  }

  /**
   * Verifica si una fecha es festivo (implementación simplificada)
   */
  private esFestivo(fecha: Date): boolean {
    // Implementación simplificada - en producción usaría una base de datos de festivos
    const festivosColombia = [
      // Festivos fijos
      '01-01', '05-01', '07-20', '08-07', '12-25',
      // Domingo de Pascua y otros móviles (simplificado)
    ];

    const fechaStr = `${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
    return festivosColombia.includes(fechaStr);
  }

  /**
   * Registra horas extras trabajadas
   */
  public async registrarHorasExtras(registro: Omit<RegistroHorasExtras, 'id' | 'createdAt' | 'updatedAt'>): Promise<RegistroHorasExtras> {
    const nuevoRegistro: RegistroHorasExtras = {
      ...registro,
      id: this.generarId(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Validar límites antes de registrar
    if (this.configuracion.validarLimites) {
      const limiteDiario = this.configuracion.limiteDiario;

      // Aquí debería verificar límites del día específico
      // Por ahora, validamos que no exceda el límite diario por registro
      if (nuevoRegistro.cantidad > limiteDiario) {
        throw new Error(`El registro excede el límite diario de ${limiteDiario} horas`);
      }
    }

    this.logger.info(`Horas extras registradas para empleado ${registro.empleadoId}: ${registro.cantidad} horas tipo ${registro.tipo}`);
    return nuevoRegistro;
  }

  /**
   * Genera reporte de horas extras por período
   */
  public generarReportePeriodo(resultados: ResultadoCalculoHorasExtras[]): {
    totalEmpleados: number;
    totalHoras: number;
    totalValor: number;
    promedioHorasPorEmpleado: number;
    promedioValorPorEmpleado: number;
    distribucionPorTipo: Record<TipoHoraExtra, { totalHoras: number; totalValor: number; porcentaje: number }>;
    empleadosSobreLimite: string[];
  } {
    const totalEmpleados = resultados.length;
    const totalHoras = resultados.reduce((sum, r) => sum + r.totalHorasExtras, 0);
    const totalValor = resultados.reduce((sum, r) => sum + r.totalValorHorasExtras, 0);

    // Distribución por tipo
    const distribucionPorTipo: Record<TipoHoraExtra, { totalHoras: number; totalValor: number; porcentaje: number }> = {} as any;

    Object.values(TipoHoraExtra).forEach(tipo => {
      const horasTipo = resultados.reduce((sum, r) => sum + r.horasExtras[tipo].cantidad, 0);
      const valorTipo = resultados.reduce((sum, r) => sum + r.horasExtras[tipo].valorTotal, 0);
      const porcentaje = totalHoras > 0 ? (horasTipo / totalHoras) * 100 : 0;

      distribucionPorTipo[tipo] = {
        totalHoras: horasTipo,
        totalValor: valorTipo,
        porcentaje
      };
    });

    // Empleados que excedieron límites
    const empleadosSobreLimite = resultados
      .filter(r => r.limitesAplicados.horasNoProcesadas > 0)
      .map(r => r.empleadoId);

    return {
      totalEmpleados,
      totalHoras,
      totalValor,
      promedioHorasPorEmpleado: totalEmpleados > 0 ? totalHoras / totalEmpleados : 0,
      promedioValorPorEmpleado: totalEmpleados > 0 ? totalValor / totalEmpleados : 0,
      distribucionPorTipo,
      empleadosSobreLimite
    };
  }

  /**
   * Genera un ID único para registros
   */
  private generarId(): string {
    return `hex-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Actualiza acumulados para control de límites
   */
  public actualizarAcumulados(empleadoId: string, periodo: Date, horas: number): void {
    const mes = periodo.getMonth();
    const anio = periodo.getFullYear();

    const claveMensual = `${empleadoId}-${mes}-${anio}`;
    const claveAnual = `${empleadoId}-${anio}`;

    const actualMensual = this.acumuladosMensuales.get(claveMensual) || 0;
    const actualAnual = this.acumuladosAnuales.get(claveAnual) || 0;

    this.acumuladosMensuales.set(claveMensual, actualMensual + horas);
    this.acumuladosAnuales.set(claveAnual, actualAnual + horas);
  }
}