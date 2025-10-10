import { AgenteCalculo } from './AgenteCalculo';
import {
  Empleado,
  Cargo,
  ConfiguracionSalario,
  ResultadoCalculoSalarioBase,
  NivelExperiencia
} from '../types/nomina.types';

/**
 * Agente de IA especializado en el cálculo de salarios base según escalafón
 *
 * Funcionalidades:
 * - Cálculo de salarios según cargo y nivel de experiencia
 * - Aplicación de bonificaciones por antigüedad
 * - Validación de salarios mínimos legales
 * - Ajustes por ubicación geográfica
 *
 * @class AgenteSalarioBase
 * @extends AgenteCalculo
 * @version 1.0.0
 */
export class AgenteSalarioBase extends AgenteCalculo {
  /**
   * Referencias legales para cálculos salariales
   */
  private static readonly REFERENCIAS_LEGALES = {
    SMLV_2025: 'Decreto 2975 de 2024 - SMLV 2025',
    MINIMO_VITAL: 'Constitución Política de Colombia Artículo 53',
    ANTIGUEDAD: 'Ley 50 de 1990 - Artículo 18',
    AUXILIO_TRANSPORTE: 'Decreto Ley 2351 de 1965'
  };

  /**
   * Factores de ajuste por ubicación geográfica
   */
  private static readonly AJUSTE_ZONA = {
    'ZONA_1': 1.10, // Bogotá, Medellín, Cali, Barranquilla
    'ZONA_2': 1.05, // Otras capitales principales
    'ZONA_3': 1.00, // Resto del país
    'ZONA_4': 0.95  // Zonas rurales o de difícil acceso
  };

  constructor() {
    super('AgenteSalarioBase');
  }

  /**
   * Calcula el salario base de un empleado
   *
   * @param empleado Datos del empleado
   * @param cargo Cargo del empleado
   * @param configuracion Configuración salarial de la empresa
   * @returns Resultado del cálculo con todos los detalles
   */
  public async calcularSalarioBase(
    empleado: Empleado,
    cargo: Cargo,
    configuracion: ConfiguracionSalario
  ): Promise<ResultadoCalculoSalarioBase> {
    this.logger.info(`Iniciando cálculo de salario base para empleado: ${empleado.id}`);

    try {
      // Validar datos requeridos
      if (!empleado.nivelExperiencia) {
        throw new Error('El empleado debe tener un nivel de experiencia definido');
      }

      if (!empleado.fechaContratacion) {
        throw new Error('El empleado debe tener una fecha de contratación definida');
      }

      if (!empleado.zonaTrabajo) {
        throw new Error('El empleado debe tener una zona de trabajo definida');
      }

      // 1. Obtener salario base según cargo y nivel de experiencia
      const salarioBaseCargo = await this.obtenerSalarioPorCargo(cargo, empleado.nivelExperiencia!);

      // 2. Calcular bonificación por antigüedad
      const bonificacionAntiguedad = this.calcularBonificacionAntiguedad(
        salarioBaseCargo,
        empleado.fechaContratacion!,
        configuracion.porcentajeAntiguedad
      );

      // 3. Aplicar ajuste por ubicación
      const salarioAjustadoZona = this.aplicarAjusteZona(
        salarioBaseCargo + bonificacionAntiguedad,
        empleado.zonaTrabajo!
      );

      // 4. Validar salario mínimo legal
      const salarioFinal = this.validarSalarioMinimo(salarioAjustadoZona);

      // 5. Verificar auxilio de transporte
      const auxilioTransporte = this.calcularAuxilioTransporte(
        salarioFinal,
        configuracion.valorAuxilioTransporte,
        configuracion.topeAuxilioTransporte
      );

      const resultado: ResultadoCalculoSalarioBase = {
        empleadoId: empleado.id,
        cargoId: cargo.id,
        salarioBaseCargo,
        bonificacionAntiguedad,
        ajusteZona: salarioAjustadoZona - (salarioBaseCargo + bonificacionAntiguedad),
        salarioFinal,
        auxilioTransporte,
        detalles: {
          fechaCalculo: new Date(),
          referenciasLegales: AgenteSalarioBase.REFERENCIAS_LEGALES,
          nivelExperiencia: empleado.nivelExperiencia!,
          antiguedadMeses: this.calcularAntiguedadMeses(empleado.fechaContratacion!),
          zonaTrabajo: empleado.zonaTrabajo!
        }
      };

      this.logger.info(`Cálculo completado. Salario final: $${salarioFinal.toLocaleString('es-CO')}`);
      return resultado;

    } catch (error) {
      this.logger.error(`Error en cálculo de salario base: ${error}`);
      throw new Error(`Error en AgenteSalarioBase: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  }

  /**
   * Obtiene el salario base según cargo y nivel de experiencia
   *
   * @param cargo Cargo del empleado
   * @param nivelExperiencia Nivel de experiencia
   * @returns Salario base según escalafón
   */
  private async obtenerSalarioPorCargo(cargo: Cargo, nivelExperiencia: NivelExperiencia): Promise<number> {
    if (!cargo.rangosSalariales) {
      throw new Error(`Cargo ${cargo.nombre} no tiene rangos salariales configurados`);
    }

    const rango = cargo.rangosSalariales.find(r => r.nivel === nivelExperiencia);
    if (!rango) {
      throw new Error(`No hay rango salarial para nivel ${nivelExperiencia} en cargo ${cargo.nombre}`);
    }

    // Para salarios variables, calcular promedio del rango
    if (rango.salarioMaximo && rango.salarioMinimo !== rango.salarioMaximo) {
      return (rango.salarioMinimo + rango.salarioMaximo) / 2;
    }

    return rango.salarioMinimo;
  }

  /**
   * Calcula bonificación por antigüedad
   *
   * @param salarioBase Salario base del cargo
   * @param fechaContratacion Fecha de contratación
   * @param porcentajeAntiguedad Porcentaje de bonificación por año
   * @returns Bonificación por antigüedad calculada
   */
  private calcularBonificacionAntiguedad(
    salarioBase: number,
    fechaContratacion: Date,
    porcentajeAntiguedad: number = 2.5
  ): number {
    const antiguedadMeses = this.calcularAntiguedadMeses(fechaContratacion);
    const antiguedadAnos = Math.floor(antiguedadMeses / 12);

    if (antiguedadAnos === 0) return 0;

    const bonificacion = (salarioBase * (porcentajeAntiguedad / 100)) * antiguedadAnos;

    this.logger.debug(`Bonificación antigüedad: ${antiguedadAnos} años, $${bonificacion.toLocaleString('es-CO')}`);
    return bonificacion;
  }

  /**
   * Aplica ajuste por zona geográfica
   *
   * @param salario Salario base a ajustar
   * @param zona Zona de trabajo
   * @returns Salario ajustado por zona
   */
  private aplicarAjusteZona(salario: number, zona: string): number {
    const factor = AgenteSalarioBase.AJUSTE_ZONA[zona as keyof typeof AgenteSalarioBase.AJUSTE_ZONA] || 1.0;
    return salario * factor;
  }

  /**
   * Valida que el salario cumpla con el mínimo legal
   *
   * @param salario Salario a validar
   * @returns Salario validado (ajustado si es necesario)
   */
  private validarSalarioMinimo(salario: number): number {
    const SMLV_2025 = 1461500; // SMLV 2025

    if (salario < SMLV_2025) {
      this.logger.warn(`Salario $${salario.toLocaleString('es-CO')} es inferior al SMLV $${SMLV_2025.toLocaleString('es-CO')}`);
      return SMLV_2025;
    }

    return salario;
  }

  /**
   * Calcula si aplica auxilio de transporte
   *
   * @param salario Salario del empleado
   * @param valorAuxilio Valor del auxilio de transporte
   * @param tope Tope para recibir auxilio
   * @returns Valor del auxilio o 0 si no aplica
   */
  private calcularAuxilioTransporte(
    salario: number,
    valorAuxilio: number = 200000,
    tope: number = 2380000 // 2 SMLV
  ): number {
    if (salario <= tope) {
      return valorAuxilio;
    }

    return 0;
  }

  /**
   * Calcula la antigüedad en meses desde la fecha de contratación
   *
   * @param fechaContratacion Fecha de contratación
   * @returns Antigüedad en meses
   */
  private calcularAntiguedadMeses(fechaContratacion: Date): number {
    const hoy = new Date();
    const contratacion = new Date(fechaContratacion);

    const meses = (hoy.getFullYear() - contratacion.getFullYear()) * 12 +
                  (hoy.getMonth() - contratacion.getMonth());

    return Math.max(0, meses);
  }

  /**
   * Realiza ajustes de salarios masivos
   *
   * @param empleados Lista de empleados a ajustar
   * @param cargos Cargos disponibles
   * @param configuración Configuración salarial
   * @returns Resultados de los cálculos
   */
  public async ajusteMasivoSalarios(
    empleados: Empleado[],
    cargos: Cargo[],
    configuracion: ConfiguracionSalario
  ): Promise<ResultadoCalculoSalarioBase[]> {
    this.logger.info(`Iniciando ajuste masivo para ${empleados.length} empleados`);

    const resultados: ResultadoCalculoSalarioBase[] = [];

    for (const empleado of empleados) {
      try {
        // Validar que el empleado tenga los datos requeridos
        if (!empleado.cargoId) {
          throw new Error(`Empleado ${empleado.id} no tiene cargo asignado`);
        }

        if (!empleado.nivelExperiencia) {
          throw new Error(`Empleado ${empleado.id} no tiene nivel de experiencia definido`);
        }

        if (!empleado.fechaContratacion) {
          throw new Error(`Empleado ${empleado.id} no tiene fecha de contratación definida`);
        }

        if (!empleado.zonaTrabajo) {
          throw new Error(`Empleado ${empleado.id} no tiene zona de trabajo definida`);
        }

        const cargo = cargos.find(c => c.id === empleado.cargoId);
        if (!cargo) {
          throw new Error(`Cargo no encontrado para empleado ${empleado.id}`);
        }

        const resultado = await this.calcularSalarioBase(empleado, cargo, configuracion);
        resultados.push(resultado);
      } catch (error) {
        this.logger.error(`Error calculando salario para empleado ${empleado.id}: ${error}`);
        throw error;
      }
    }

    this.logger.info(`Ajuste masivo completado. ${resultados.length} salarios calculados`);
    return resultados;
  }

  /**
   * Genera reporte de ajustes salariales
   *
   * @param resultados Resultados de cálculos
   * @returns Reporte con estadísticas
   */
  public generarReporteAjustes(resultados: ResultadoCalculoSalarioBase[]) {
    const salariosAnteriores = resultados.map(r => r.salarioBaseCargo);
    const salariosNuevos = resultados.map(r => r.salarioFinal);

    const promedioAnterior = salariosAnteriores.reduce((a, b) => a + b, 0) / salariosAnteriores.length;
    const promedioNuevo = salariosNuevos.reduce((a, b) => a + b, 0) / salariosNuevos.length;

    const totalBonificaciones = resultados.reduce((sum, r) => sum + r.bonificacionAntiguedad, 0);
    const totalAjustesZona = resultados.reduce((sum, r) => sum + r.ajusteZona, 0);

    return {
      totalEmpleados: resultados.length,
      promedioSalarioAnterior: promedioAnterior,
      promedioSalarioNuevo: promedioNuevo,
      aumentoPromedio: promedioNuevo - promedioAnterior,
      porcentajeAumento: ((promedioNuevo - promedioAnterior) / promedioAnterior) * 100,
      totalBonificaciones,
      totalAjustesZona,
      fechaReporte: new Date()
    };
  }
}