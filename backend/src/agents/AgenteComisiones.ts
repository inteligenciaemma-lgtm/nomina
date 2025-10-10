import { AgenteCalculo } from './AgenteCalculo';
import {
  Empleado,
  ConfiguracionLegal,
  TipoComision,
  RegistroComision,
  EscalonComision,
  ConfiguracionImpuestosComisiones,
  ResultadoCalculoComisiones
} from '../types/nomina.types';

/**
 * Agente de IA especializado en el cálculo de comisiones variables
 *
 * Funcionalidades:
 * - Cálculo de comisiones fijas, porcentuales, escalonadas y mixtas
 * - Aplicación de impuestos y retenciones sobre comisiones
 * - Validación de condiciones y límites legales
 * - Control de aprobaciones y estados
 * - Soporte para múltiples proyectos y conceptos
 *
 * @class AgenteComisiones
 * @extends AgenteCalculo
 * @version 1.0.0
 */
export class AgenteComisiones extends AgenteCalculo {
  /**
   * Configuración predeterminada de impuestos según legislación colombiana
   */
  private static readonly IMPUESTOS_PREDETERMINADOS = {
    aplicarRetencion: true,
    porcentajeRetencion: 10, // 10% retención en la fuente para comisiones
    minimoGravable: 0, // No hay mínimo en Colombia para comisiones
    excluirSeguridadSocial: false, // Las comisiones sí afectan seguridad social
  };

  /**
   * Límites y restricciones legales para comisiones
   */
  private static readonly LIMITES_LEGALES = {
    MAXIMO_PORCENTAJE: 100, // Máximo 100% de comisión
    MINIMO_BASE: 0, // No hay mínimo establecido
    REQUIERE_APROBACION: true, // Las comisiones requieren aprobación
  };

  /**
   * Referencias legales para cálculos de comisiones
   */
  private static readonly REFERENCIAS_LEGALES = {
    ESTATUTO_TRIBUTARIO: 'Estatuto Tributario - Artículos 383, 384, 405',
    RETENCION_FUENTE: 'Decreto 4505 de 2023 - Retención en la fuente',
    COMISIONES: 'Ley 1438 de 2011 - Regulación de comisiones',
    SEGURIDAD_SOCIAL: 'Ley 100 de 1993 - Base de cálculo para aportes'
  };

  private configuracionImpuestos: ConfiguracionImpuestosComisiones;
  private acumuladosMensuales: Map<string, number> = new Map();

  constructor(configuracionImpuestos?: Partial<ConfiguracionImpuestosComisiones>) {
    super('AgenteComisiones');

    this.configuracionImpuestos = {
      aplicarRetencion: configuracionImpuestos?.aplicarRetencion ?? AgenteComisiones.IMPUESTOS_PREDETERMINADOS.aplicarRetencion,
      porcentajeRetencion: configuracionImpuestos?.porcentajeRetencion ?? AgenteComisiones.IMPUESTOS_PREDETERMINADOS.porcentajeRetencion,
      minimoGravable: configuracionImpuestos?.minimoGravable ?? AgenteComisiones.IMPUESTOS_PREDETERMINADOS.minimoGravable,
      excluirSeguridadSocial: configuracionImpuestos?.excluirSeguridadSocial ?? AgenteComisiones.IMPUESTOS_PREDETERMINADOS.excluirSeguridadSocial,
    };
  }

  /**
   * Calcula comisiones para un empleado en un período específico
   *
   * @param empleado Empleado para calcular comisiones
   * @param registros Registros de comisiones del período
   * @param periodo Fechas de inicio y fin del período
   * @param configuracionLegal Configuración legal vigente
   * @returns Resultado completo del cálculo
   */
  public async calcularComisiones(
    empleado: Empleado,
    registros: RegistroComision[],
    periodo: { fechaInicio: Date; fechaFin: Date },
    configuracionLegal: ConfiguracionLegal
  ): Promise<ResultadoCalculoComisiones> {
    return this.ejecutarConMedicion('calcularComisiones', async () => {
      this.logger.info(`Calculando comisiones para empleado: ${empleado.id}`);

      try {
        // Validar datos requeridos
        if (!registros || registros.length === 0) {
          this.logger.info('No hay registros de comisiones para procesar, retornando cero');

          // Crear resultado con ceros para todos los tipos de comisión
          const comisionesVacias: ResultadoCalculoComisiones['comisiones'] = {} as any;
          Object.values(TipoComision).forEach(tipo => {
            comisionesVacias[tipo] = {
              cantidad: 0,
              valorTotal: 0,
              detalles: []
            };
          });

          return {
            empleadoId: empleado.id,
            periodo,
            registros: [],
            comisiones: comisionesVacias,
            totalComisiones: 0,
            retencionFuente: 0,
            valorNeto: 0,
            impuestos: {
              retencionCalculada: 0,
              baseGravable: 0,
              porcentajeAplicado: 0
            },
            detalles: {
              fechaCalculo: new Date(),
              referenciasLegales: AgenteComisiones.REFERENCIAS_LEGALES,
              registrosProcesados: 0,
              validacionImpuestos: this.configuracionImpuestos.aplicarRetencion,
              observaciones: 'No hay registros de comisiones para procesar'
            }
          };
        }

        // 1. Validar y filtrar registros
        const registrosValidos = this.validarRegistrosComisiones(registros, empleado.id, periodo);

        // 2. Agrupar por tipo de comisión
        const comisionesPorTipo = this.agruparComisionesPorTipo(registrosValidos);

        // 3. Calcular valores por tipo
        const calculoPorTipo = await this.calcularValoresPorTipo(comisionesPorTipo, empleado);

        // 4. Calcular totales
        const totalComisiones = Object.values(calculoPorTipo).reduce((sum, item) => sum + item.valorTotal, 0);

        // 5. Calcular retención en la fuente
        const impuestos = this.calcularRetencionFuente(totalComisiones);

        // 6. Calcular valor neto
        const valorNeto = totalComisiones - impuestos.retencionCalculada;

        const resultado: ResultadoCalculoComisiones = {
          empleadoId: empleado.id,
          periodo,
          registros: registrosValidos,
          comisiones: calculoPorTipo,
          totalComisiones,
          retencionFuente: impuestos.retencionCalculada,
          valorNeto,
          impuestos,
          detalles: {
            fechaCalculo: new Date(),
            referenciasLegales: AgenteComisiones.REFERENCIAS_LEGALES,
            registrosProcesados: registrosValidos.length,
            validacionImpuestos: this.configuracionImpuestos.aplicarRetencion,
            observaciones: this.generarObservaciones(calculoPorTipo, impuestos)
          }
        };

        this.logger.info(`Cálculo completado. Total comisiones: $${totalComisiones.toLocaleString('es-CO')}, Neto: $${valorNeto.toLocaleString('es-CO')}`);
        return resultado;

      } catch (error) {
        this.logger.error(`Error en cálculo de comisiones: ${error}`);
        throw new Error(`Error en AgenteComisiones: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    });
  }

  /**
   * Valida y filtra registros de comisiones
   */
  private validarRegistrosComisiones(
    registros: RegistroComision[],
    empleadoId: string,
    periodo: { fechaInicio: Date; fechaFin: Date }
  ): RegistroComision[] {
    return registros.filter(registro => {
      // Validar que el registro pertenezca al empleado
      if (registro.empleadoId !== empleadoId) {
        this.logger.warn(`Registro ${registro.id} no pertenece al empleado ${empleadoId}`);
        return false;
      }

      // Validar que esté dentro del período
      if (registro.periodo.fechaInicio < periodo.fechaInicio ||
          registro.periodo.fechaFin > periodo.fechaFin) {
        this.logger.warn(`Registro ${registro.id} está fuera del período`);
        return false;
      }

      // Validar que esté aprobado o pagado
      if (registro.estado === 'RECHAZADA') {
        this.logger.warn(`Registro ${registro.id} está rechazado`);
        return false;
      }

      // Validar datos según tipo
      if (!this.validarDatosPorTipo(registro)) {
        this.logger.warn(`Registro ${registro.id} tiene datos inválidos para su tipo ${registro.tipo}`);
        return false;
      }

      return true;
    });
  }

  /**
   * Valida datos específicos según tipo de comisión
   */
  private validarDatosPorTipo(registro: RegistroComision): boolean {
    switch (registro.tipo) {
      case TipoComision.FIJA:
        return registro.valorFijo !== undefined && registro.valorFijo > 0;

      case TipoComision.PORCENTUAL:
        return registro.baseCalculo !== undefined &&
               registro.baseCalculo > 0 &&
               registro.porcentaje !== undefined &&
               registro.porcentaje > 0 &&
               registro.porcentaje <= AgenteComisiones.LIMITES_LEGALES.MAXIMO_PORCENTAJE;

      case TipoComision.ESCALONADA:
        return registro.baseCalculo !== undefined &&
               registro.baseCalculo > 0 &&
               registro.escalones !== undefined &&
               registro.escalones.length > 0;

      case TipoComision.MIXTA:
        return (registro.valorFijo !== undefined && registro.valorFijo > 0) ||
               (registro.baseCalculo !== undefined && registro.baseCalculo > 0 && registro.porcentaje !== undefined && registro.porcentaje > 0);

      default:
        return false;
    }
  }

  /**
   * Agrupa comisiones por tipo
   */
  private agruparComisionesPorTipo(registros: RegistroComision[]): Map<TipoComision, RegistroComision[]> {
    const agrupado = new Map<TipoComision, RegistroComision[]>();

    // Inicializar todos los tipos
    Object.values(TipoComision).forEach(tipo => {
      agrupado.set(tipo, []);
    });

    // Agrupar registros
    registros.forEach(registro => {
      const lista = agrupado.get(registro.tipo) || [];
      lista.push(registro);
      agrupado.set(registro.tipo, lista);
    });

    return agrupado;
  }

  /**
   * Calcula valores por tipo de comisión
   */
  private async calcularValoresPorTipo(
    comisionesPorTipo: Map<TipoComision, RegistroComision[]>,
    empleado: Empleado
  ): Promise<ResultadoCalculoComisiones['comisiones']> {
    const resultado: ResultadoCalculoComisiones['comisiones'] = {} as any;

    for (const [tipo, registros] of comisionesPorTipo) {
      const valores = registros.map(registro => this.calcularValorComision(registro, tipo));
      const valorTotal = valores.reduce((sum, valor) => sum + valor, 0);

      resultado[tipo] = {
        cantidad: registros.length,
        valorTotal,
        detalles: registros
      };
    }

    return resultado;
  }

  /**
   * Calcula el valor de una comisión según su tipo
   */
  private calcularValorComision(registro: RegistroComision, tipo: TipoComision): number {
    switch (tipo) {
      case TipoComision.FIJA:
        return this.redondearFinanciero(registro.valorFijo!);

      case TipoComision.PORCENTUAL:
        return this.redondearFinanciero(registro.baseCalculo! * (registro.porcentaje! / 100));

      case TipoComision.ESCALONADA:
        return this.calcularComisionEscalonada(registro.baseCalculo!, registro.escalones!);

      case TipoComision.MIXTA:
        return this.calcularComisionMixta(registro);

      default:
        return 0;
    }
  }

  /**
   * Calcula comisión escalonada
   */
  private calcularComisionEscalonada(baseCalculo: number, escalones: EscalonComision[]): number {
    let valorTotal = 0;
    let baseRestante = baseCalculo;

    for (const escalon of escalones) {
      if (baseRestante <= 0) break;

      const rango = escalon.hasta ? escalon.hasta - escalon.desde : Infinity;
      const aplicable = Math.min(baseRestante, rango);

      const valorEscalon = this.redondearFinanciero(aplicable * (escalon.porcentaje / 100));
      valorTotal += valorEscalon;

      if (escalon.bono) {
        valorTotal += escalon.bono;
      }

      baseRestante -= aplicable;
    }

    return valorTotal;
  }

  /**
   * Calcula comisión mixta (fija + porcentual)
   */
  private calcularComisionMixta(registro: RegistroComision): number {
    let valorTotal = 0;

    // Parte fija
    if (registro.valorFijo) {
      valorTotal += this.redondearFinanciero(registro.valorFijo);
    }

    // Parte porcentual
    if (registro.baseCalculo && registro.porcentaje) {
      valorTotal += this.redondearFinanciero(registro.baseCalculo * (registro.porcentaje / 100));
    }

    return valorTotal;
  }

  /**
   * Calcula retención en la fuente sobre comisiones
   */
  private calcularRetencionFuente(totalComisiones: number) {
    if (!this.configuracionImpuestos.aplicarRetencion) {
      return {
        retencionCalculada: 0,
        baseGravable: totalComisiones,
        porcentajeAplicado: 0
      };
    }

    if (totalComisiones <= this.configuracionImpuestos.minimoGravable) {
      return {
        retencionCalculada: 0,
        baseGravable: totalComisiones,
        porcentajeAplicado: 0
      };
    }

    const retencionCalculada = this.redondearFinanciero(
      totalComisiones * (this.configuracionImpuestos.porcentajeRetencion / 100)
    );

    return {
      retencionCalculada,
      baseGravable: totalComisiones,
      porcentajeAplicado: this.configuracionImpuestos.porcentajeRetencion
    };
  }

  /**
   * Genera observaciones para el resultado
   */
  private generarObservaciones(
    calculoPorTipo: ResultadoCalculoComisiones['comisiones'],
    impuestos: ResultadoCalculoComisiones['impuestos']
  ): string | undefined {
    const observaciones: string[] = [];

    // Verificar tipos de comisión utilizados
    const tiposUsados = Object.entries(calculoPorTipo)
      .filter(([_, item]) => item.cantidad > 0)
      .map(([tipo, _]) => tipo);

    if (tiposUsados.length > 0) {
      observaciones.push(`Tipos de comisión: ${tiposUsados.join(', ')}`);
    }

    // Verificar retención
    if (impuestos.retencionCalculada > 0) {
      observaciones.push(`Retención en la fuente aplicada: ${impuestos.porcentajeAplicado}%`);
    }

    return observaciones.length > 0 ? observaciones.join('. ') : undefined;
  }

  /**
   * Registra una nueva comisión
   */
  public async registrarComision(
    comision: Omit<RegistroComision, 'id' | 'createdAt' | 'updatedAt' | 'estado'>
  ): Promise<RegistroComision> {
    const nuevaComision: RegistroComision = {
      ...comision,
      id: this.generarId(),
      estado: 'PENDIENTE',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Validar datos según tipo
    if (!this.validarDatosPorTipo(nuevaComision)) {
      throw new Error('Datos inválidos para el tipo de comisión especificado');
    }

    this.logger.info(`Comisión registrada para empleado ${comision.empleadoId}: ${comision.concepto} tipo ${comision.tipo}`);
    return nuevaComision;
  }

  /**
   * Aprueba una comisión pendiente
   */
  public async aprobarComision(
    comisionId: string,
    aprobadoPor: string,
    observaciones?: string
  ): Promise<RegistroComision> {
    // Aquí en producción se buscaría en la base de datos
    const comision = this.buscarComisionPorId(comisionId);

    if (!comision) {
      throw new Error(`Comisión ${comisionId} no encontrada`);
    }

    if (comision.estado !== 'PENDIENTE') {
      throw new Error(`La comisión ${comisionId} no está en estado PENDIENTE`);
    }

    const comisionActualizada: RegistroComision = {
      ...comision,
      estado: 'APROBADA',
      aprobadoPor,
      updatedAt: new Date()
    };

    this.logger.info(`Comisión ${comisionId} aprobada por ${aprobadoPor}`);
    return comisionActualizada;
  }

  /**
   * Rechaza una comisión pendiente
   */
  public async rechazarComision(
    comisionId: string,
    rechazadoPor: string,
    motivo: string
  ): Promise<RegistroComision> {
    const comision = this.buscarComisionPorId(comisionId);

    if (!comision) {
      throw new Error(`Comisión ${comisionId} no encontrada`);
    }

    if (comision.estado !== 'PENDIENTE') {
      throw new Error(`La comisión ${comisionId} no está en estado PENDIENTE`);
    }

    const comisionActualizada: RegistroComision = {
      ...comision,
      estado: 'RECHAZADA',
      aprobadoPor: rechazadoPor,
      condiciones: motivo,
      updatedAt: new Date()
    };

    this.logger.warn(`Comisión ${comisionId} rechazada por ${rechazadoPor}: ${motivo}`);
    return comisionActualizada;
  }

  /**
   * Genera reporte de comisiones por período
   */
  public generarReportePeriodo(resultados: ResultadoCalculoComisiones[]): {
    totalEmpleados: number;
    totalComisiones: number;
    totalRetencion: number;
    totalNeto: number;
    promedioComisionesPorEmpleado: number;
    distribucionPorTipo: Record<TipoComision, { totalEmpleados: number; totalValor: number; porcentaje: number }>;
    empleadosMayorComision: Array<{ empleadoId: string; totalComisiones: number }>;
  } {
    const totalEmpleados = resultados.length;
    const totalComisiones = resultados.reduce((sum, r) => sum + r.totalComisiones, 0);
    const totalRetencion = resultados.reduce((sum, r) => sum + r.retencionFuente, 0);
    const totalNeto = resultados.reduce((sum, r) => sum + r.valorNeto, 0);

    // Distribución por tipo
    const distribucionPorTipo: Record<TipoComision, { totalEmpleados: number; totalValor: number; porcentaje: number }> = {} as any;

    Object.values(TipoComision).forEach(tipo => {
      const empleadosConTipo = resultados.filter(r => r.comisiones[tipo].cantidad > 0);
      const totalTipo = empleadosConTipo.reduce((sum, r) => sum + r.comisiones[tipo].valorTotal, 0);

      distribucionPorTipo[tipo] = {
        totalEmpleados: empleadosConTipo.length,
        totalValor: totalTipo,
        porcentaje: totalComisiones > 0 ? (totalTipo / totalComisiones) * 100 : 0
      };
    });

    // Empleados con mayores comisiones
    const empleadosMayorComision = resultados
      .map(r => ({ empleadoId: r.empleadoId, totalComisiones: r.totalComisiones }))
      .sort((a, b) => b.totalComisiones - a.totalComisiones)
      .slice(0, 10);

    return {
      totalEmpleados,
      totalComisiones,
      totalRetencion,
      totalNeto,
      promedioComisionesPorEmpleado: totalEmpleados > 0 ? totalComisiones / totalEmpleados : 0,
      distribucionPorTipo,
      empleadosMayorComision
    };
  }

  /**
   * Busca una comisión por ID (simulación para tests)
   */
  private buscarComisionPorId(comisionId: string): RegistroComision | null {
    // En producción esto buscaría en la base de datos
    // Para testing y desarrollo, retornamos null
    return null;
  }

  /**
   * Genera un ID único para registros
   */
  private generarId(): string {
    return `com-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}