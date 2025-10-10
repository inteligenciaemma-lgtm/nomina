/**
 * FÓRMULAS DINÁMICAS PARA CÁLCULOS DE NÓMINA COLOMBIA
 * Sistema de fórmulas matemáticas basado en legislación laboral colombiana
 * IMPORTANTE: Todas las fórmulas están basadas en datos oficiales reales
 */

import {
  SMLV,
  AUXILIO_TRANSPORTE,
  UVT,
  APORTES_SEGURIDAD_SOCIAL,
  PARAFISCALES,
  JORNADAS_LABORALES,
  RECARGOS,
  PRESTACIONES,
  RETENCION_FUENTE,
  BASES_COTIZACION
} from './constants';

import type {
  CalculoHorasExtras,
  CalculoPrestaciones,
  CalculoSeguridadSocial,
  CalculoParafiscales,
  CalculoRetencion
} from '../types/nomina.types';

// =====================================================
// FÓRMULAS BÁSICAS DE SALARIO
// =====================================================

/**
 * Calcula el valor de la hora ordinaria
 * Fórmula: Salario mensual / 240 horas
 */
export const calcularValorHoraOrdinaria = (salarioMensual: number): number => {
  return salarioMensual / JORNADAS_LABORALES.HORAS_MES;
};

/**
 * Valida si un salario cumple con el mínimo legal
 */
export const validarSalarioMinimo = (salario: number): boolean => {
  return salario >= SMLV.ACTUAL;
};

/**
 * Determina si un empleado tiene derecho al auxilio de transporte
 * Aplica para salarios hasta 2 SMLV
 */
export const tieneDerechoAuxilioTransporte = (salario: number): boolean => {
  return salario <= (SMLV.ACTUAL * 2);
};

// =====================================================
// FÓRMULAS DE HORAS EXTRAS
// =====================================================

/**
 * Calcula todas las modalidades de horas extras
 */
export const calcularHorasExtras = (
  salarioBase: number,
  horasExtrasData: {
    horasExtrasDiurnas: number;
    horasExtrasNocturnas: number;
    horasDominicales: number;
    horasExtrasNocturnaDominical: number;
  }
): CalculoHorasExtras => {
  const valorHoraOrdinaria = calcularValorHoraOrdinaria(salarioBase);

  // Aplicar recargos según legislación colombiana
  const valorHorasExtrasDiurnas = valorHoraOrdinaria * (1 + RECARGOS.HORA_EXTRA_DIURNA);
  const valorHorasExtrasNocturnas = valorHoraOrdinaria * (1 + RECARGOS.HORA_EXTRA_NOCTURNA);
  const valorHorasDominicales = valorHoraOrdinaria * (1 + RECARGOS.TRABAJO_DOMINICAL);
  const valorHorasExtrasNocturnaDominical = valorHoraOrdinaria * (1 + RECARGOS.HORA_EXTRA_NOCTURNA_DOMINICAL);

  // Calcular valores totales
  const totalHorasExtrasDiurnas = horasExtrasData.horasExtrasDiurnas * valorHorasExtrasDiurnas;
  const totalHorasExtrasNocturnas = horasExtrasData.horasExtrasNocturnas * valorHorasExtrasNocturnas;
  const totalHorasDominicales = horasExtrasData.horasDominicales * valorHorasDominicales;
  const totalHorasExtrasNocturnaDominical = horasExtrasData.horasExtrasNocturnaDominical * valorHorasExtrasNocturnaDominical;

  return {
    horasOrdinarias: JORNADAS_LABORALES.HORAS_MES,
    horasExtrasDiurnas: horasExtrasData.horasExtrasDiurnas,
    horasExtrasNocturnas: horasExtrasData.horasExtrasNocturnas,
    horasDominicales: horasExtrasData.horasDominicales,
    horasExtrasNocturnaDominical: horasExtrasData.horasExtrasNocturnaDominical,
    valorHoraOrdinaria,
    valorHorasExtrasDiurnas: totalHorasExtrasDiurnas,
    valorHorasExtrasNocturnas: totalHorasExtrasNocturnas,
    valorHorasDominicales: totalHorasDominicales,
    valorHorasExtrasNocturnaDominical: totalHorasExtrasNocturnaDominical,
    totalHorasExtras: totalHorasExtrasDiurnas + totalHorasExtrasNocturnas +
                     totalHorasDominicales + totalHorasExtrasNocturnaDominical
  };
};

// =====================================================
// FÓRMULAS DE PRESTACIONES SOCIALES
// =====================================================

/**
 * Calcula cesantías según legislación colombiana
 * Fórmula: (Salario promedio × Días trabajados) / 360
 */
export const calcularCesantias = (
  salarioPromedio: number,
  diasTrabajados: number
): number => {
  return (salarioPromedio * diasTrabajados) / JORNADAS_LABORALES.DIAS_AÑO;
};

/**
 * Calcula intereses sobre cesantías
 * Fórmula: (Cesantías × 12% × Días) / 360
 */
export const calcularInteresesCesantias = (
  cesantias: number,
  diasTrabajados: number
): number => {
  return (cesantias * PRESTACIONES.CESANTIAS.INTERES_ANUAL * diasTrabajados) / JORNADAS_LABORALES.DIAS_AÑO;
};

/**
 * Calcula prima de servicios
 * Fórmula: (Salario promedio × Días trabajados) / 360
 */
export const calcularPrimaServicios = (
  salarioPromedio: number,
  diasTrabajados: number
): number => {
  return (salarioPromedio * diasTrabajados) / JORNADAS_LABORALES.DIAS_AÑO;
};

/**
 * Calcula vacaciones
 * Fórmula: (Salario básico × 15 días) / 30
 */
export const calcularVacaciones = (salarioBasico: number): number => {
  return (salarioBasico * PRESTACIONES.VACACIONES.DIAS_POR_AÑO) / 30;
};

/**
 * Calcula todas las prestaciones sociales de una vez
 */
export const calcularPrestacionesSociales = (
  salarioBasico: number,
  salarioPromedio: number,
  diasTrabajados: number
): CalculoPrestaciones => {
  const cesantias = calcularCesantias(salarioPromedio, diasTrabajados);
  const interesesCesantias = calcularInteresesCesantias(cesantias, diasTrabajados);
  const primaServicios = calcularPrimaServicios(salarioPromedio, diasTrabajados);
  const vacaciones = calcularVacaciones(salarioBasico);

  return {
    cesantias,
    interesesCesantias,
    primaServicios,
    vacaciones,
    diasTrabajados,
    salarioPromedio
  };
};

// =====================================================
// FÓRMULAS DE SEGURIDAD SOCIAL
// =====================================================

/**
 * Calcula aportes a salud (EPS)
 */
export const calcularAportesSalud = (salarioBase: number): { empleador: number; trabajador: number } => {
  // Validar base mínima y máxima
  const baseCalculo = Math.max(
    SMLV.ACTUAL * BASES_COTIZACION.MINIMA,
    Math.min(salarioBase, SMLV.ACTUAL * BASES_COTIZACION.MAXIMA)
  );

  const aporteEmpleador = baseCalculo * APORTES_SEGURIDAD_SOCIAL.SALUD.EMPLEADOR;
  const aporteTrabajador = baseCalculo * APORTES_SEGURIDAD_SOCIAL.SALUD.TRABAJADOR;

  return {
    empleador: aporteEmpleador,
    trabajador: aporteTrabajador
  };
};

/**
 * Calcula aportes a pensión
 */
export const calcularAportesPension = (salarioBase: number): {
  empleador: number;
  trabajador: number;
  fondoSolidaridad: number
} => {
  // Validar base mínima y máxima
  const baseCalculo = Math.max(
    SMLV.ACTUAL * BASES_COTIZACION.MINIMA,
    Math.min(salarioBase, SMLV.ACTUAL * BASES_COTIZACION.MAXIMA)
  );

  const aporteEmpleador = baseCalculo * APORTES_SEGURIDAD_SOCIAL.PENSION.EMPLEADOR;
  const aporteTrabajador = baseCalculo * APORTES_SEGURIDAD_SOCIAL.PENSION.TRABAJADOR;

  // Fondo de solidaridad para salarios >= 4 SMLV
  const fondoSolidaridad = salarioBase >= (SMLV.ACTUAL * BASES_COTIZACION.FONDO_SOLIDARIDAD_MINIMA)
    ? baseCalculo * APORTES_SEGURIDAD_SOCIAL.PENSION.FONDO_SOLIDARIDAD
    : 0;

  return {
    empleador: aporteEmpleador,
    trabajador: aporteTrabajador,
    fondoSolidaridad
  };
};

/**
 * Calcula aporte ARL según nivel de riesgo
 */
export const calcularAporteARL = (salarioBase: number, nivelRiesgo: 1 | 2 | 3 | 4 | 5): number => {
  const baseCalculo = Math.max(
    SMLV.ACTUAL * BASES_COTIZACION.MINIMA,
    Math.min(salarioBase, SMLV.ACTUAL * BASES_COTIZACION.MAXIMA)
  );

  const porcentajes = {
    1: APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_I,
    2: APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_II,
    3: APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_III,
    4: APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_IV,
    5: APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_V
  };

  return baseCalculo * porcentajes[nivelRiesgo];
};

/**
 * Calcula todos los aportes de seguridad social
 */
export const calcularSeguridadSocial = (
  salarioBase: number,
  nivelRiesgoARL: 1 | 2 | 3 | 4 | 5
): CalculoSeguridadSocial => {
  const baseCalculo = Math.max(
    SMLV.ACTUAL * BASES_COTIZACION.MINIMA,
    Math.min(salarioBase, SMLV.ACTUAL * BASES_COTIZACION.MAXIMA)
  );

  const salud = calcularAportesSalud(salarioBase);
  const pension = calcularAportesPension(salarioBase);
  const aporteARL = calcularAporteARL(salarioBase, nivelRiesgoARL);

  return {
    salud: {
      baseCalculo,
      porcentajeEmpleador: APORTES_SEGURIDAD_SOCIAL.SALUD.EMPLEADOR,
      porcentajeTrabajador: APORTES_SEGURIDAD_SOCIAL.SALUD.TRABAJADOR,
      aporteEmpleador: salud.empleador,
      aporteTrabajador: salud.trabajador
    },
    pension: {
      baseCalculo,
      porcentajeEmpleador: APORTES_SEGURIDAD_SOCIAL.PENSION.EMPLEADOR,
      porcentajeTrabajador: APORTES_SEGURIDAD_SOCIAL.PENSION.TRABAJADOR,
      aporteEmpleador: pension.empleador,
      aporteTrabajador: pension.trabajador,
      fondoSolidaridad: pension.fondoSolidaridad
    },
    arl: {
      baseCalculo,
      nivelRiesgo: nivelRiesgoARL,
      porcentaje: [
        APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_I,
        APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_II,
        APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_III,
        APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_IV,
        APORTES_SEGURIDAD_SOCIAL.ARL.CLASE_V
      ][nivelRiesgoARL - 1],
      aporteEmpleador: aporteARL
    }
  };
};

// =====================================================
// FÓRMULAS DE APORTES PARAFISCALES
// =====================================================

/**
 * Calcula aportes parafiscales (SENA, ICBF, CCF)
 */
export const calcularParafiscales = (
  salarioBase: number,
  numeroEmpleados: number = 50 // Para determinar exención SENA
): CalculoParafiscales => {
  const baseCalculo = salarioBase;

  // SENA está exento para empresas con menos de 50 empleados
  const exentoSENA = numeroEmpleados < 50;
  const aportesSENA = exentoSENA ? 0 : baseCalculo * PARAFISCALES.SENA;
  const aportesICBF = baseCalculo * PARAFISCALES.ICBF;
  const aportesCCF = baseCalculo * PARAFISCALES.CCF;

  return {
    sena: {
      baseCalculo,
      porcentaje: PARAFISCALES.SENA,
      valor: aportesSENA,
      exento: exentoSENA
    },
    icbf: {
      baseCalculo,
      porcentaje: PARAFISCALES.ICBF,
      valor: aportesICBF
    },
    ccf: {
      baseCalculo,
      porcentaje: PARAFISCALES.CCF,
      valor: aportesCCF
    },
    total: aportesSENA + aportesICBF + aportesCCF
  };
};

// =====================================================
// FÓRMULAS DE RETENCIÓN EN LA FUENTE
// =====================================================

/**
 * Calcula retención en la fuente según tabla oficial
 */
export const calcularRetencionFuente = (
  salarioBase: number,
  deducciones: {
    dependientes?: number;
    interesesVivienda?: number;
    salud?: number;
    otros?: number;
  } = {}
): CalculoRetencion => {
  // Convertir salario a UVT
  const uvtBase = salarioBase / UVT.VALOR_2024_2025;

  // Encontrar rango en tabla de retención
  const rango = RETENCION_FUENTE.find(r => uvtBase >= r.desde && uvtBase < r.hasta);

  if (!rango) {
    throw new Error('No se pudo determinar el rango de retención');
  }

  // Calcular retención según fórmula oficial
  // Retención = ((UVT base - UVT a restar) × Porcentaje) × Valor UVT
  const retencionSinDeducciones = Math.max(0,
    ((uvtBase - rango.uvtRestar) * rango.porcentaje) * UVT.VALOR_2024_2025
  );

  // Aplicar deducciones permitidas
  const totalDeducciones = Object.values(deducciones).reduce((sum, val) => sum + (val || 0), 0);
  const retencionFinal = Math.max(0, retencionSinDeducciones - totalDeducciones);

  return {
    baseCalculo: salarioBase,
    uvtBase,
    rangoUVT: rango,
    retencionCalculada: retencionSinDeducciones,
    deducciones: {
      dependientes: deducciones.dependientes || 0,
      interesesVivienda: deducciones.interesesVivienda || 0,
      salud: deducciones.salud || 0,
      otros: deducciones.otros || 0,
      total: (deducciones.dependientes || 0) + (deducciones.interesesVivienda || 0) + (deducciones.salud || 0) + (deducciones.otros || 0)
    },
    retencionFinal
  };
};

// =====================================================
// FÓRMULAS DE VALIDACIÓN
// =====================================================

/**
 * Valida límites legales de horas extras
 */
export const validarLimitesHorasExtras = (
  horasExtrasDiarias: number,
  horasExtrasSemanales: number
): { valido: boolean; errores: string[] } => {
  const errores: string[] = [];

  if (horasExtrasDiarias > 2) {
    errores.push('No se pueden trabajar más de 2 horas extras por día');
  }

  if (horasExtrasSemanales > 12) {
    errores.push('No se pueden trabajar más de 12 horas extras por semana');
  }

  return {
    valido: errores.length === 0,
    errores
  };
};

/**
 * Redondea valores monetarios según estándar colombiano
 */
export const redondearValorMonetario = (valor: number, precision: number = 0): number => {
  return Math.round(valor * Math.pow(10, precision)) / Math.pow(10, precision);
};

/**
 * Formatea valores monetarios para mostrar
 */
export const formatearValorMonetario = (valor: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(valor);
};