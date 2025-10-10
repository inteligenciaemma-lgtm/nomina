/**
 * CONSTANTES REALES PARA SISTEMA DE NÓMINA COLOMBIA
 * Datos oficiales extraídos de fuentes gubernamentales
 * Actualización: 2025-09-13
 */

// =====================================================
// SALARIOS MÍNIMOS LEGALES VIGENTES (SMLV)
// =====================================================
export const SMLV = {
  2024: 1300000,
  2025: 1461500,
  ACTUAL: 1461500 // Actualizar según año vigente
} as const;

export const AUXILIO_TRANSPORTE = {
  2024: 162000,
  2025: 200000,
  ACTUAL: 200000 // Actualizar según año vigente
} as const;

// =====================================================
// UNIDAD DE VALOR TRIBUTARIO (UVT)
// =====================================================
export const UVT = {
  VALOR_2024_2025: 47065
} as const;

// =====================================================
// SEGURIDAD SOCIAL - PORCENTAJES OFICIALES
// =====================================================
export const APORTES_SEGURIDAD_SOCIAL = {
  SALUD: {
    EMPLEADOR: 0.085, // 8.5%
    TRABAJADOR: 0.04, // 4%
    TOTAL: 0.125 // 12.5%
  },
  PENSION: {
    EMPLEADOR: 0.12, // 12%
    TRABAJADOR: 0.04, // 4%
    TOTAL: 0.16, // 16%
    FONDO_SOLIDARIDAD: 0.01 // 1% adicional para salarios >= 4 SMLV
  },
  ARL: {
    CLASE_I: 0.00522, // Riesgo mínimo - 0.522%
    CLASE_II: 0.01044, // Riesgo bajo - 1.044%
    CLASE_III: 0.02436, // Riesgo medio - 2.436%
    CLASE_IV: 0.04350, // Riesgo alto - 4.350%
    CLASE_V: 0.06960 // Riesgo máximo - 6.960%
  }
} as const;

// =====================================================
// APORTES PARAFISCALES
// =====================================================
export const PARAFISCALES = {
  SENA: 0.02, // 2%
  ICBF: 0.03, // 3%
  CCF: 0.04, // 4%
  TOTAL: 0.09 // 9%
} as const;

// =====================================================
// BASES DE COTIZACIÓN
// =====================================================
export const BASES_COTIZACION = {
  MINIMA: 1, // 1 SMLV
  MAXIMA: 25, // 25 SMLV
  FONDO_SOLIDARIDAD_MINIMA: 4 // 4 SMLV
} as const;

// =====================================================
// JORNADAS LABORALES (REFORMA 2023-2026)
// =====================================================
export const JORNADAS_LABORALES = {
  2024: 46, // horas semanales
  2025: 44, // horas semanales
  2026: 42, // horas semanales
  HORAS_MES: 240, // Para cálculo de valor hora (8h/día * 30 días)
  DIAS_AÑO: 360 // Para cálculo de prestaciones (30 días * 12 meses)
} as const;

// =====================================================
// HORARIOS Y RECARGOS
// =====================================================
export const HORARIOS = {
  JORNADA_DIURNA: {
    INICIO: '06:00',
    FIN: '19:00'
  },
  JORNADA_NOCTURNA: {
    INICIO: '19:00',
    FIN: '06:00'
  }
} as const;

export const RECARGOS = {
  TRABAJO_NOCTURNO: 0.35, // 35% adicional
  HORA_EXTRA_DIURNA: 0.25, // 25% adicional
  HORA_EXTRA_NOCTURNA: 0.75, // 75% adicional
  TRABAJO_DOMINICAL: 1.00, // 100% adicional
  HORA_EXTRA_NOCTURNA_DOMINICAL: 1.50 // 150% adicional
} as const;

// =====================================================
// PRESTACIONES SOCIALES
// =====================================================
export const PRESTACIONES = {
  CESANTIAS: {
    PORCENTAJE_ANUAL: 1, // Un mes por año
    INTERES_ANUAL: 0.12 // 12% anual
  },
  PRIMA_SERVICIOS: {
    PORCENTAJE_ANUAL: 1, // Un mes por año
    PAGOS_POR_AÑO: 2 // Junio y diciembre
  },
  VACACIONES: {
    DIAS_POR_AÑO: 15 // 15 días hábiles
  }
} as const;

// =====================================================
// TABLA RETENCIÓN EN LA FUENTE 2024-2025
// =====================================================
export const RETENCION_FUENTE = [
  { desde: 0, hasta: 95, porcentaje: 0, uvtRestar: 0 },
  { desde: 95, hasta: 150, porcentaje: 0.19, uvtRestar: 18 },
  { desde: 150, hasta: 360, porcentaje: 0.28, uvtRestar: 31 },
  { desde: 360, hasta: 640, porcentaje: 0.33, uvtRestar: 49 },
  { desde: 640, hasta: 945, porcentaje: 0.35, uvtRestar: 62 },
  { desde: 945, hasta: 2300, porcentaje: 0.37, uvtRestar: 81 },
  { desde: 2300, hasta: Infinity, porcentaje: 0.39, uvtRestar: 127 }
] as const;

// =====================================================
// TIPOS DE IDENTIFICACIÓN VÁLIDOS
// =====================================================
export const TIPOS_IDENTIFICACION = {
  CC: 'Cédula de Ciudadanía',
  CE: 'Cédula de Extranjería',
  PP: 'Pasaporte',
  NIT: 'Número de Identificación Tributaria'
} as const;

// =====================================================
// TIPOS DE CONTRATO LABORAL
// =====================================================
export const TIPOS_CONTRATO = {
  INDEFINIDO: 'A término indefinido',
  FIJO: 'A término fijo',
  OBRA_LABOR: 'Por obra o labor determinada',
  APRENDIZAJE: 'Contrato de aprendizaje'
} as const;

// =====================================================
// ESTADOS DE NÓMINA
// =====================================================
export const ESTADOS_NOMINA = {
  BORRADOR: 'Borrador',
  PROCESADA: 'Procesada',
  PAGADA: 'Pagada',
  CERRADA: 'Cerrada'
} as const;

// =====================================================
// CONCEPTOS BASE DE NÓMINA
// =====================================================
export const CONCEPTOS_BASE = {
  DEVENGADOS: {
    SALARIO_BASICO: 'SAL_BAS',
    HORA_EXTRA_DIURNA: 'HED',
    HORA_EXTRA_NOCTURNA: 'HEN',
    HORA_DOMINICAL: 'HD',
    AUXILIO_TRANSPORTE: 'AUX_TRANS',
    COMISIONES: 'COM',
    BONIFICACIONES: 'BON'
  },
  DEDUCCIONES: {
    SALUD_TRABAJADOR: 'SAL_TRAB',
    PENSION_TRABAJADOR: 'PEN_TRAB',
    FONDO_SOLIDARIDAD: 'FSP',
    RETENCION_FUENTE: 'RET_FTE',
    PRESTAMOS: 'PREST',
    EMBARGOS: 'EMB'
  },
  SEGURIDAD_SOCIAL: {
    SALUD_EMPLEADOR: 'SAL_EMP',
    PENSION_EMPLEADOR: 'PEN_EMP',
    ARL: 'ARL'
  },
  PARAFISCALES: {
    SENA: 'SENA',
    ICBF: 'ICBF',
    CCF: 'CCF'
  }
} as const;

// =====================================================
// FECHAS LÍMITE PARA PAGOS Y DECLARACIONES
// =====================================================
export const FECHAS_LIMITE = {
  SALARIOS: 30, // Día máximo del mes
  PRIMA_JUNIO: { mes: 6, dia: 30 },
  PRIMA_DICIEMBRE: { mes: 12, dia: 20 },
  CESANTIAS_CONSIGNACION: { mes: 2, dia: 14 },
  INTERESES_CESANTIAS: { mes: 1, dia: 31 },
  PILA_DECLARACION: 10 // Día 10 del mes siguiente
} as const;

// =====================================================
// CONFIGURACIÓN POR DEFECTO DEL MOTOR
// =====================================================
export const CONFIG_MOTOR_DEFAULT = {
  USAR_FORMULAS_PERSONALIZADAS: true,
  VALIDAR_LIMITES_LEGALES: true,
  CALCULAR_PRESTACIONES_AUTOMATICAMENTE: true,
  APLICAR_REDONDEOS: true,
  PRECISION_DECIMALES: 2,
  MODO_DEBUG: false
} as const;

// =====================================================
// FORMATOS DE FECHA Y HORA
// =====================================================
export const FORMATOS = {
  FECHA: 'YYYY-MM-DD',
  FECHA_HORA: 'YYYY-MM-DD HH:mm:ss',
  SOLO_TIEMPO: 'HH:mm',
  FECHA_DISPLAY: 'DD/MM/YYYY',
  FECHA_COMPLETA: 'dddd, DD [de] MMMM [de] YYYY'
} as const;

// =====================================================
// LÍMITES DEL SISTEMA
// =====================================================
export const LIMITES_SISTEMA = {
  MAX_HORAS_EXTRAS_DIA: 2, // Máximo 2 horas extras por día
  MAX_HORAS_EXTRAS_SEMANA: 12, // Máximo 12 horas extras por semana
  MAX_EMPLEADOS_LIQUIDACION: 1000, // Límite para procesamiento masivo
  TIMEOUT_CALCULO_AGENTE: 30000, // 30 segundos timeout por agente
  MAX_INTENTOS_CALCULO: 3 // Máximo 3 intentos si falla un cálculo
} as const;

// =====================================================
// URLS DE SERVICIOS EXTERNOS
// =====================================================
export const URLS_OFICIALES = {
  MINTRABAJO: 'https://www.mintrabajo.gov.co/',
  CALCULADORA_LABORAL: 'https://app2.mintrabajo.gov.co/calculadoralaboral/',
  DANE: 'https://www.dane.gov.co/',
  DIAN: 'https://www.dian.gov.co/',
  FUNCION_PUBLICA: 'https://www.funcionpublica.gov.co/'
} as const;

// =====================================================
// MENSAJES DE ERROR ESTÁNDAR
// =====================================================
export const MENSAJES_ERROR = {
  EMPLEADO_NO_ENCONTRADO: 'Empleado no encontrado',
  PERIODO_NO_VALIDO: 'Período de nómina no válido',
  SALARIO_INFERIOR_MINIMO: 'El salario no puede ser inferior al mínimo legal',
  DATOS_INCOMPLETOS: 'Datos incompletos para el cálculo',
  FORMULA_INVALIDA: 'Fórmula de cálculo inválida',
  AGENTE_NO_DISPONIBLE: 'Agente de cálculo no disponible',
  LIMITE_HORAS_EXTRAS: 'Se excede el límite legal de horas extras'
} as const;