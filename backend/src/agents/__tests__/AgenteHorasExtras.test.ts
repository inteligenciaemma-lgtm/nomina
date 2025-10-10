import { AgenteHorasExtras } from '../AgenteHorasExtras';
import { Empleado, ConfiguracionLegal, TipoHoraExtra, RegistroHorasExtras } from '../../types/nomina.types';

describe('AgenteHorasExtras', () => {
  let agente: AgenteHorasExtras;
  let empleado: Empleado;
  let configuracionLegal: ConfiguracionLegal;

  beforeEach(() => {
    agente = new AgenteHorasExtras({
      requerirAprobacion: false // Para tests no requerir aprobación
    });

    empleado = {
      id: '1',
      identificacion: '123456789',
      tipoIdentificacion: 'CC',
      nombres: 'Juan',
      apellidos: 'Pérez',
      fechaNacimiento: new Date('1990-01-01'),
      fechaIngreso: new Date('2022-01-01'),
      cargo: 'Desarrollador Senior',
      salarioBase: 3000000,
      tipoContrato: 'INDEFINIDO',
      centroCosto: 'TI',
      eps: 'EPS1',
      afp: 'AFP1',
      ccf: 'CCF1',
      nivelRiesgoARL: 2,
      activo: true,
      created_at: new Date(),
      updated_at: new Date()
    };

    configuracionLegal = {
      SMLV_2024: 1300000,
      SMLV_2025: 1461500,
      AUXILIO_TRANSPORTE_2024: 162000,
      AUXILIO_TRANSPORTE_2025: 200000,
      UVT_2024_2025: 47065
    };
  });

  describe('calcularHorasExtras', () => {
    it('debe calcular correctamente horas extras diurnas', async () => {
      const registros: RegistroHorasExtras[] = [
        {
          id: '1',
          empleadoId: '1',
          fecha: new Date('2024-09-14T10:00:00'),
          tipo: TipoHoraExtra.DIURNA,
          cantidad: 2,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularHorasExtras(empleado, registros, periodo, configuracionLegal);

      expect(resultado.empleadoId).toBe('1');
      expect(resultado.valorHoraOrdinaria).toBeCloseTo(12500, 2); // 3,000,000 / 240
      expect(resultado.horasExtras[TipoHoraExtra.DIURNA].cantidad).toBe(2);
      expect(resultado.horasExtras[TipoHoraExtra.DIURNA].valorUnitario).toBeCloseTo(15625, 2); // 12,500 * 1.25
      expect(resultado.horasExtras[TipoHoraExtra.DIURNA].valorTotal).toBeCloseTo(31250, 2);
      expect(resultado.totalHorasExtras).toBe(2);
      expect(resultado.totalValorHorasExtras).toBeCloseTo(31250, 2);
    });

    it('debe calcular correctamente horas extras nocturnas', async () => {
      const registros: RegistroHorasExtras[] = [
        {
          id: '1',
          empleadoId: '1',
          fecha: new Date('2024-09-14T22:00:00'),
          tipo: TipoHoraExtra.NOCTURNA,
          cantidad: 3,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularHorasExtras(empleado, registros, periodo, configuracionLegal);

      expect(resultado.horasExtras[TipoHoraExtra.NOCTURNA].cantidad).toBe(3);
      expect(resultado.horasExtras[TipoHoraExtra.NOCTURNA].porcentajeRecargo).toBe(75);
      expect(resultado.horasExtras[TipoHoraExtra.NOCTURNA].valorUnitario).toBeCloseTo(21875, 2); // 12,500 * 1.75
      expect(resultado.horasExtras[TipoHoraExtra.NOCTURNA].valorTotal).toBeCloseTo(65625, 2);
    });

    it('debe calcular correctamente horas extras dominicales', async () => {
      const registros: RegistroHorasExtras[] = [
        {
          id: '1',
          empleadoId: '1',
          fecha: new Date('2024-09-15T10:00:00'), // Domingo
          tipo: TipoHoraExtra.DOMINICAL,
          cantidad: 4,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularHorasExtras(empleado, registros, periodo, configuracionLegal);

      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL].cantidad).toBe(4);
      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL].porcentajeRecargo).toBe(100);
      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL].valorUnitario).toBeCloseTo(25000, 2); // 12,500 * 2.00
      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL].valorTotal).toBeCloseTo(100000, 2);
    });

    it('debe calcular correctamente horas extras dominicales nocturnas', async () => {
      const registros: RegistroHorasExtras[] = [
        {
          id: '1',
          empleadoId: '1',
          fecha: new Date('2024-09-15T23:00:00'), // Domingo nocturno
          tipo: TipoHoraExtra.DOMINICAL_NOCTURNA,
          cantidad: 2,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularHorasExtras(empleado, registros, periodo, configuracionLegal);

      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL_NOCTURNA].cantidad).toBe(2);
      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL_NOCTURNA].porcentajeRecargo).toBe(150);
      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL_NOCTURNA].valorUnitario).toBeCloseTo(31250, 2); // 12,500 * 2.50
      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL_NOCTURNA].valorTotal).toBeCloseTo(62500, 2);
    });

    it('debe procesar múltiples tipos de horas extras', async () => {
      const registros: RegistroHorasExtras[] = [
        {
          id: '1',
          empleadoId: '1',
          fecha: new Date('2024-09-14T10:00:00'),
          tipo: TipoHoraExtra.DIURNA,
          cantidad: 2,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '2',
          empleadoId: '1',
          fecha: new Date('2024-09-14T22:00:00'),
          tipo: TipoHoraExtra.NOCTURNA,
          cantidad: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '3',
          empleadoId: '1',
          fecha: new Date('2024-09-15T10:00:00'),
          tipo: TipoHoraExtra.DOMINICAL,
          cantidad: 3,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularHorasExtras(empleado, registros, periodo, configuracionLegal);

      expect(resultado.totalHorasExtras).toBe(6);
      expect(resultado.horasExtras[TipoHoraExtra.DIURNA].cantidad).toBe(2);
      expect(resultado.horasExtras[TipoHoraExtra.NOCTURNA].cantidad).toBe(1);
      expect(resultado.horasExtras[TipoHoraExtra.DOMINICAL].cantidad).toBe(3);
      expect(resultado.totalValorHorasExtras).toBeCloseTo(128125, 2); // 31,250 + 21,875 + 75,000
    });

    it('debe filtrar registros fuera del período', async () => {
      const registros: RegistroHorasExtras[] = [
        {
          id: '1',
          empleadoId: '1',
          fecha: new Date('2024-08-15T10:00:00'), // Fuera del período (agosto)
          tipo: TipoHoraExtra.DIURNA,
          cantidad: 2,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '2',
          empleadoId: '1',
          fecha: new Date('2024-09-15T10:00:00'), // Dentro del período
          tipo: TipoHoraExtra.DIURNA,
          cantidad: 3,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularHorasExtras(empleado, registros, periodo, configuracionLegal);

      expect(resultado.totalHorasExtras).toBe(3);
      expect(resultado.detalles.registrosProcesados).toBe(1);
    });

    it('debe retornar cero si no hay registros', async () => {
      const registros: RegistroHorasExtras[] = [];
      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularHorasExtras(empleado, registros, periodo, configuracionLegal);

      expect(resultado.totalHorasExtras).toBe(0);
      expect(resultado.totalValorHorasExtras).toBe(0);
      expect(resultado.detalles.registrosProcesados).toBe(0);
      expect(resultado.detalles.observaciones).toBe('No hay registros de horas extras para procesar');
    });
  });

  describe('detectarTipoHoraExtra', () => {
    it('debe detectar hora diurna en día hábil', () => {
      const fecha = new Date('2024-09-13T14:00:00'); // Viernes 2 PM
      const tipo = agente.detectarTipoHoraExtra(fecha);
      expect(tipo).toBe(TipoHoraExtra.DIURNA);
    });

    it('debe detectar hora nocturna en día hábil', () => {
      const fecha = new Date('2024-09-13T23:00:00'); // Viernes 11 PM
      const tipo = agente.detectarTipoHoraExtra(fecha);
      expect(tipo).toBe(TipoHoraExtra.NOCTURNA);
    });

    it('debe detectar hora dominical diurna', () => {
      const fecha = new Date('2024-09-15T14:00:00'); // Domingo 2 PM
      const tipo = agente.detectarTipoHoraExtra(fecha);
      expect(tipo).toBe(TipoHoraExtra.DOMINICAL);
    });

    it('debe detectar hora dominical nocturna', () => {
      const fecha = new Date('2024-09-15T23:00:00'); // Domingo 11 PM
      const tipo = agente.detectarTipoHoraExtra(fecha);
      expect(tipo).toBe(TipoHoraExtra.DOMINICAL_NOCTURNA);
    });

    it('debe detectar hora nocturna temprano', () => {
      const fecha = new Date('2024-09-13T05:00:00'); // Viernes 5 AM
      const tipo = agente.detectarTipoHoraExtra(fecha);
      expect(tipo).toBe(TipoHoraExtra.NOCTURNA);
    });
  });

  describe('registrarHorasExtras', () => {
    it('debe registrar horas extras correctamente', async () => {
      const registro = {
        empleadoId: '1',
        fecha: new Date('2024-09-14T10:00:00'),
        tipo: TipoHoraExtra.DIURNA,
        cantidad: 2,
        descripcion: 'Sobretiempo proyecto X'
      };

      const resultado = await agente.registrarHorasExtras(registro);

      expect(resultado.empleadoId).toBe('1');
      expect(resultado.tipo).toBe(TipoHoraExtra.DIURNA);
      expect(resultado.cantidad).toBe(2);
      expect(resultado.descripcion).toBe('Sobretiempo proyecto X');
      expect(resultado.id).toMatch(/^hex-\d+-[a-z0-9]+$/);
    });

    it('debe lanzar error si las horas exceden límite diario', async () => {
      const agenteEstricto = new AgenteHorasExtras({
        validarLimites: true,
        limiteDiario: 4,
        requerirAprobacion: false
      });

      const registro = {
        empleadoId: '1',
        fecha: new Date('2024-09-14T10:00:00'),
        tipo: TipoHoraExtra.DIURNA,
        cantidad: 5, // Excede límite de 4
        descripcion: 'Exceso de horas'
      };

      await expect(agenteEstricto.registrarHorasExtras(registro))
        .rejects.toThrow('El registro excede el límite diario de 4 horas');
    });
  });

  describe('generarReportePeriodo', () => {
    it('debe generar reporte correctamente con múltiples resultados', async () => {
      const resultados = [
        {
          empleadoId: '1',
          totalHorasExtras: 10,
          totalValorHorasExtras: 150000,
          horasExtras: {
            [TipoHoraExtra.DIURNA]: { cantidad: 5, valorTotal: 62500 },
            [TipoHoraExtra.NOCTURNA]: { cantidad: 3, valorTotal: 52500 },
            [TipoHoraExtra.DOMINICAL]: { cantidad: 2, valorTotal: 35000 },
            [TipoHoraExtra.DOMINICAL_NOCTURNA]: { cantidad: 0, valorTotal: 0 }
          },
          limitesAplicados: { horasNoProcesadas: 0 }
        },
        {
          empleadoId: '2',
          totalHorasExtras: 8,
          totalValorHorasExtras: 120000,
          horasExtras: {
            [TipoHoraExtra.DIURNA]: { cantidad: 4, valorTotal: 50000 },
            [TipoHoraExtra.NOCTURNA]: { cantidad: 2, valorTotal: 35000 },
            [TipoHoraExtra.DOMINICAL]: { cantidad: 2, valorTotal: 35000 },
            [TipoHoraExtra.DOMINICAL_NOCTURNA]: { cantidad: 0, valorTotal: 0 }
          },
          limitesAplicados: { horasNoProcesadas: 0 }
        }
      ] as any;

      const reporte = agente.generarReportePeriodo(resultados);

      expect(reporte.totalEmpleados).toBe(2);
      expect(reporte.totalHoras).toBe(18);
      expect(reporte.totalValor).toBe(270000);
      expect(reporte.promedioHorasPorEmpleado).toBe(9);
      expect(reporte.promedioValorPorEmpleado).toBe(135000);
      expect(reporte.empleadosSobreLimite).toHaveLength(0);

      // Verificar distribución por tipo
      expect(reporte.distribucionPorTipo[TipoHoraExtra.DIURNA].totalHoras).toBe(9);
      expect(reporte.distribucionPorTipo[TipoHoraExtra.DIURNA].porcentaje).toBe(50);
      expect(reporte.distribucionPorTipo[TipoHoraExtra.NOCTURNA].totalHoras).toBe(5);
      expect(reporte.distribucionPorTipo[TipoHoraExtra.NOCTURNA].porcentaje).toBeCloseTo(27.78, 2);
    });

    it('debe identificar empleados sobre límite', async () => {
      const resultados = [
        {
          empleadoId: '1',
          totalHorasExtras: 50,
          horasExtras: {
            [TipoHoraExtra.DIURNA]: { cantidad: 50, valorTotal: 0 },
            [TipoHoraExtra.NOCTURNA]: { cantidad: 0, valorTotal: 0 },
            [TipoHoraExtra.DOMINICAL]: { cantidad: 0, valorTotal: 0 },
            [TipoHoraExtra.DOMINICAL_NOCTURNA]: { cantidad: 0, valorTotal: 0 }
          },
          limitesAplicados: { horasNoProcesadas: 5 }
        },
        {
          empleadoId: '2',
          totalHorasExtras: 10,
          horasExtras: {
            [TipoHoraExtra.DIURNA]: { cantidad: 10, valorTotal: 0 },
            [TipoHoraExtra.NOCTURNA]: { cantidad: 0, valorTotal: 0 },
            [TipoHoraExtra.DOMINICAL]: { cantidad: 0, valorTotal: 0 },
            [TipoHoraExtra.DOMINICAL_NOCTURNA]: { cantidad: 0, valorTotal: 0 }
          },
          limitesAplicados: { horasNoProcesadas: 0 }
        }
      ] as any;

      const reporte = agente.generarReportePeriodo(resultados);

      expect(reporte.empleadosSobreLimite).toEqual(['1']);
    });
  });

  describe('calcularValorHoraOrdinaria', () => {
    it('debe calcular valor hora ordinaria correctamente', () => {
      const agenteTest = new AgenteHorasExtras();
      const valor = (agenteTest as any).calcularValorHoraOrdinaria(3000000);
      expect(valor).toBeCloseTo(12500, 2); // 3,000,000 / 240
    });

    it('debe redondear correctamente valores decimales', () => {
      const agenteTest = new AgenteHorasExtras();
      const valor = (agenteTest as any).calcularValorHoraOrdinaria(2500000);
      expect(valor).toBeCloseTo(10416.67, 2); // 2,500,000 / 240 = 10416.666...
    });
  });
});