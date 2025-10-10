/**
 * TIPOS DE DATOS PARA SISTEMA DE NÓMINA COLOMBIA
 * Basado en legislación laboral colombiana vigente 2024-2025
 */

// Datos básicos de configuración legal
export interface ConfiguracionLegal {
  readonly SMLV_2024: number;
  readonly SMLV_2025: number;
  readonly AUXILIO_TRANSPORTE_2024: number;
  readonly AUXILIO_TRANSPORTE_2025: number;
  readonly UVT_2024_2025: number;
}

// Escalafón salarial por cargos
export interface EscalafonSalarial {
  id: string;
  cargo: string;
  nivelSalarial: number;
  salarioBaseMinimo: number;
  salarioBaseMaximo: number;
  requiereExperiencia: number; // meses
  descripcion: string;
  activo: boolean;
}

// Información del empleado (versión extendida para agentes)
export interface Empleado {
  id: string;
  identificacion: string;
  tipoIdentificacion: 'CC' | 'CE' | 'PP' | 'NIT';
  nombres: string;
  apellidos: string;
  fechaNacimiento: Date;
  fechaIngreso: Date;
  fechaContratacion?: Date; // Para cálculos de antigüedad
  cargo: string;
  cargoId?: string; // Para relación con tabla de cargos
  salarioBase: number;
  tipoContrato: 'INDEFINIDO' | 'FIJO' | 'OBRA_LABOR' | 'APRENDIZAJE';
  centroCosto: string;
  eps: string;
  afp: string;
  ccf: string;
  nivelRiesgoARL: 1 | 2 | 3 | 4 | 5;
  nivelExperiencia?: NivelExperiencia; // Para cálculos escalafón
  zonaTrabajo?: string; // Para ajustes salariales por ubicación
  activo: boolean;
  created_at: Date;
  updated_at: Date;
}

// Conceptos de nómina
export interface ConceptoNomina {
  id: string;
  codigo: string;
  nombre: string;
  tipo: 'DEVENGADO' | 'DEDUCCION' | 'SEGURIDAD_SOCIAL' | 'PARAFISCAL';
  esBase: boolean; // Si afecta base de cálculo de otras prestaciones
  esGravable: boolean; // Si está sujeto a retención en la fuente
  formula?: string; // Fórmula dinámica para cálculo automático
  porcentaje?: number;
  valorFijo?: number;
  activo: boolean;
}

// Registro detallado de nómina
export interface DetalleNomina {
  id: string;
  empleadoId: string;
  periodoId: string;
  conceptoId: string;
  cantidad?: number; // Para horas, días, etc.
  porcentaje?: number;
  valorCalculado: number;
  baseCalculo?: number;
  observaciones?: string;
  created_at: Date;
}

// Período de nómina
export interface PeriodoNomina {
  id: string;
  año: number;
  mes: number;
  tipo: 'MENSUAL' | 'QUINCENAL' | 'SEMANAL';
  fechaInicio: Date;
  fechaFin: Date;
  fechaPago: Date;
  estado: 'BORRADOR' | 'PROCESADA' | 'PAGADA' | 'CERRADA';
  totalDevengado: number;
  totalDeducciones: number;
  totalNeto: number;
  procesadoPor: string;
  created_at: Date;
  updated_at: Date;
}

// Tipos específicos para cálculos

export interface CalculoHorasExtras {
  horasOrdinarias: number;
  horasExtrasDiurnas: number;
  horasExtrasNocturnas: number;
  horasDominicales: number;
  horasExtrasNocturnaDominical: number;
  valorHoraOrdinaria: number;
  valorHorasExtrasDiurnas: number;
  valorHorasExtrasNocturnas: number;
  valorHorasDominicales: number;
  valorHorasExtrasNocturnaDominical: number;
  totalHorasExtras: number;
}

// Tipos extendidos para horas extras con IA
export enum TipoHoraExtra {
  DIURNA = 'DIURNA',
  NOCTURNA = 'NOCTURNA',
  DOMINICAL = 'DOMINICAL',
  DOMINICAL_NOCTURNA = 'DOMINICAL_NOCTURNA'
}

export interface RegistroHorasExtras {
  id: string;
  empleadoId: string;
  fecha: Date;
  tipo: TipoHoraExtra;
  cantidad: number;
  descripcion?: string;
  proyecto?: string;
  aprobadoPor?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConfiguracionHorasExtras {
  limiteDiario: number;
  limiteMensual: number;
  limiteAnual: number;
  porcentajes: {
    [key in TipoHoraExtra]: number;
  };
  validarLimites: boolean;
  requerirAprobacion: boolean;
}

export interface ResultadoCalculoHorasExtras {
  empleadoId: string;
  periodo: {
    fechaInicio: Date;
    fechaFin: Date;
  };
  salarioBase: number;
  valorHoraOrdinaria: number;
  horasExtras: {
    [key in TipoHoraExtra]: {
      cantidad: number;
      valorUnitario: number;
      valorTotal: number;
      porcentajeRecargo: number;
    };
  };
  totalHorasExtras: number;
  totalValorHorasExtras: number;
  limitesAplicados: {
    excedeDiario: boolean;
    excedeMensual: boolean;
    excedeAnual: boolean;
    horasNoProcesadas: number;
  };
  detalles: {
    fechaCalculo: Date;
    referenciasLegales: Record<string, string>;
    registrosProcesados: number;
    validacionLegal: boolean;
    observaciones?: string;
  };
}

export interface CalculoPrestaciones {
  cesantias: number;
  interesesCesantias: number;
  primaServicios: number;
  vacaciones: number;
  diasTrabajados: number;
  salarioPromedio: number;
}

export interface CalculoSeguridadSocial {
  salud: {
    baseCalculo: number;
    porcentajeEmpleador: number;
    porcentajeTrabajador: number;
    aporteEmpleador: number;
    aporteTrabajador: number;
  };
  pension: {
    baseCalculo: number;
    porcentajeEmpleador: number;
    porcentajeTrabajador: number;
    aporteEmpleador: number;
    aporteTrabajador: number;
    fondoSolidaridad?: number;
  };
  arl: {
    baseCalculo: number;
    nivelRiesgo: number;
    porcentaje: number;
    aporteEmpleador: number;
  };
}

export interface CalculoParafiscales {
  sena: {
    baseCalculo: number;
    porcentaje: number;
    valor: number;
    exento: boolean;
  };
  icbf: {
    baseCalculo: number;
    porcentaje: number;
    valor: number;
  };
  ccf: {
    baseCalculo: number;
    porcentaje: number;
    valor: number;
  };
  total: number;
}

export interface CalculoRetencion {
  baseCalculo: number;
  uvtBase: number;
  rangoUVT: {
    desde: number;
    hasta: number;
    porcentaje: number;
    uvtRestar: number;
  };
  retencionCalculada: number;
  deducciones: {
    dependientes: number;
    interesesVivienda: number;
    salud: number;
    otros: number;
    total: number;
  };
  retencionFinal: number;
}

// Resultado completo de liquidación
export interface LiquidacionNomina {
  empleado: Empleado;
  periodo: PeriodoNomina;
  salarioBase: number;
  devengados: {
    salarioBasico: number;
    horasExtras: CalculoHorasExtras;
    comisiones: number;
    bonificaciones: number;
    auxilioTransporte: number;
    otros: number;
    totalDevengado: number;
  };
  deducciones: {
    seguridadSocial: CalculoSeguridadSocial;
    retencionFuente: CalculoRetencion;
    prestamos: number;
    embargos: number;
    otros: number;
    totalDeducciones: number;
  };
  aportes: {
    seguridadSocial: CalculoSeguridadSocial;
    parafiscales: CalculoParafiscales;
    totalAportes: number;
  };
  prestaciones: CalculoPrestaciones;
  netoAPagar: number;
  costoTotal: number; // Incluye aportes patronales
}

// Respuesta de los agentes de IA
export interface RespuestaAgente {
  agente: string;
  exito: boolean;
  resultado?: any;
  error?: string;
  tiempoEjecucion: number;
  observaciones?: string;
}

// Configuración del motor de nómina
export interface ConfiguracionMotor {
  usarFormulasPersonalizadas: boolean;
  validarLimitesLegales: boolean;
  calcularPrestacionesAutomaticamente: boolean;
  aplicarRedondeos: boolean;
  precision: number;
  modoDebug: boolean;
}

// Auditoría y trazabilidad
export interface LogCalculoNomina {
  id: string;
  empleadoId: string;
  periodoId: string;
  agente: string;
  concepto: string;
  formulaUtilizada?: string;
  valoresEntrada: Record<string, any>;
  valorCalculado: number;
  timestamp: Date;
  usuario: string;
}

// Tipos para reportes
export interface ReporteNomina {
  id: string;
  nombre: string;
  tipo: 'PDF' | 'EXCEL' | 'CSV' | 'JSON';
  plantilla: string;
  filtros: Record<string, any>;
  columnas: string[];
  ordenamiento: string;
  created_at: Date;
}

// Tipos para integración con terceros
export interface IntegracionExterna {
  id: string;
  proveedor: string;
  tipo: 'ERP' | 'CONTABILIDAD' | 'BANCOS' | 'GOBIERNO';
  configuracion: Record<string, any>;
  activo: boolean;
  ultimaSincronizacion?: Date;
}

// Tipos para agentes de IA
export enum NivelExperiencia {
  JUNIOR = 'JUNIOR',
  MEDIO = 'MEDIO',
  SENIOR = 'SENIOR',
  EXPERTO = 'EXPERTO',
  LIDER = 'LIDER'
}

export interface RangoSalarial {
  nivel: NivelExperiencia;
  salarioMinimo: number;
  salarioMaximo?: number;
}

export interface Cargo {
  id: string;
  nombre: string;
  descripcion?: string;
  rangosSalariales: RangoSalarial[];
  activo: boolean;
}

export interface ConfiguracionSalario {
  porcentajeAntiguedad?: number;
  valorAuxilioTransporte?: number;
  topeAuxilioTransporte?: number;
  ajusteZona?: boolean;
  validarSMLV?: boolean;
}

export interface ResultadoCalculoSalarioBase {
  empleadoId: string;
  cargoId: string;
  salarioBaseCargo: number;
  bonificacionAntiguedad: number;
  ajusteZona: number;
  salarioFinal: number;
  auxilioTransporte: number;
  detalles: {
    fechaCalculo: Date;
    referenciasLegales: Record<string, string>;
    nivelExperiencia: NivelExperiencia;
    antiguedadMeses: number;
    zonaTrabajo: string;
  };
}

// Tipos para cálculo de comisiones
export enum TipoComision {
  FIJA = 'FIJA',
  PORCENTUAL = 'PORCENTUAL',
  ESCALONADA = 'ESCALONADA',
  MIXTA = 'MIXTA'
}

export interface RegistroComision {
  id: string;
  empleadoId: string;
  periodo: {
    fechaInicio: Date;
    fechaFin: Date;
  };
  tipo: TipoComision;
  concepto: string;
  baseCalculo?: number;
  valorFijo?: number;
  porcentaje?: number;
  escalones?: EscalonComision[];
  condiciones?: string;
  projecto?: string;
  aprobadoPor?: string;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'PAGADA';
  createdAt: Date;
  updatedAt: Date;
}

export interface EscalonComision {
  desde: number;
  hasta?: number;
  porcentaje: number;
  bono?: number;
}

export interface ConfiguracionImpuestosComisiones {
  aplicarRetencion: boolean;
  porcentajeRetencion: number;
  minimoGravable: number;
  excluirSeguridadSocial: boolean;
}

export interface ResultadoCalculoComisiones {
  empleadoId: string;
  periodo: {
    fechaInicio: Date;
    fechaFin: Date;
  };
  registros: RegistroComision[];
  comisiones: {
    [key in TipoComision]: {
      cantidad: number;
      valorTotal: number;
      detalles: RegistroComision[];
    };
  };
  totalComisiones: number;
  retencionFuente: number;
  valorNeto: number;
  impuestos: {
    retencionCalculada: number;
    baseGravable: number;
    porcentajeAplicado: number;
  };
  detalles: {
    fechaCalculo: Date;
    referenciasLegales: Record<string, string>;
    registrosProcesados: number;
    validacionImpuestos: boolean;
    observaciones?: string;
  };
}
