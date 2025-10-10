import winston from 'winston';

/**
 * Clase base para todos los agentes de cálculo de nómina
 *
 * Proporciona funcionalidades comunes como:
 * - Logging estructurado
 * - Manejo de errores
 * - Métricas de rendimiento
 * - Validaciones básicas
 *
 * @class AgenteCalculo
 * @version 1.0.0
 */
export abstract class AgenteCalculo {
  protected logger: winston.Logger;
  protected nombreAgente: string;

  constructor(nombreAgente: string) {
    this.nombreAgente = nombreAgente;
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: `logs/${nombreAgente.toLowerCase()}.log` })
      ]
    });
  }

  /**
   * Valida los datos de entrada antes de realizar cálculos
   *
   * @param datos Datos a validar
   * @param camposRequeridos Campos que son obligatorios
   * @throws Error si faltan datos requeridos
   */
  protected validarDatos(datos: any, camposRequeridos: string[]): void {
    const faltantes = camposRequeridos.filter(campo => !datos[campo]);

    if (faltantes.length > 0) {
      throw new Error(`Faltan datos requeridos: ${faltantes.join(', ')}`);
    }
  }

  /**
   * Registra métricas de rendimiento del agente
   *
   * @param operacion Nombre de la operación realizada
   * @param duracion Tiempo de ejecución en milisegundos
   * @param datosAdicionales Datos adicionales para el registro
   */
  protected registrarMetricas(
    operacion: string,
    duracion: number,
    datosAdicionales: Record<string, any> = {}
  ): void {
    this.logger.info(`Métrica - ${operacion}`, {
      agente: this.nombreAgente,
      duracionMs: duracion,
      timestamp: new Date().toISOString(),
      ...datosAdicionales
    });
  }

  /**
   * Formatea valores monetarios para Colombia
   *
   * @param valor Valor a formatear
   * @returns Valor formateado como moneda colombiana
   */
  protected formatearMoneda(valor: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(valor);
  }

  /**
   * Redondea un valor a 2 decimales (para cálculos financieros)
   *
   * @param valor Valor a redondear
   * @returns Valor redondeado
   */
  protected redondearFinanciero(valor: number): number {
    return Math.round(valor * 100) / 100;
  }

  /**
   * Ejecuta una operación con medición de tiempo y manejo de errores
   *
   * @param operacion Nombre descriptivo de la operación
   * @param callback Función a ejecutar
   * @returns Resultado de la operación
   */
  protected async ejecutarConMedicion<T>(
    operacion: string,
    callback: () => Promise<T>
  ): Promise<T> {
    const inicio = Date.now();

    try {
      const resultado = await callback();
      const duracion = Date.now() - inicio;

      this.registrarMetricas(operacion, duracion);
      return resultado;

    } catch (error) {
      const duracion = Date.now() - inicio;

      this.logger.error(`Error en ${operacion}`, {
        error: error instanceof Error ? error.message : 'Error desconocido',
        duracionMs: duracion,
        stack: error instanceof Error ? error.stack : undefined
      });

      throw error;
    }
  }
}