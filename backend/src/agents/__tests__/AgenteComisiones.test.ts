import { AgenteComisiones } from '../AgenteComisiones';
import { Empleado, ConfiguracionLegal, TipoComision, RegistroComision, EscalonComision } from '../../types/nomina.types';

describe('AgenteComisiones', () => {
  let agente: AgenteComisiones;
  let empleado: Empleado;
  let configuracionLegal: ConfiguracionLegal;

  beforeEach(() => {
    agente = new AgenteComisiones();

    empleado = {
      id: '1',
      identificacion: '123456789',
      tipoIdentificacion: 'CC',
      nombres: 'Juan',
      apellidos: 'Pérez',
      fechaNacimiento: new Date('1990-01-01'),
      fechaIngreso: new Date('2022-01-01'),
      cargo: 'Vendedor Senior',
      salarioBase: 3000000,
      tipoContrato: 'INDEFINIDO',
      centroCosto: 'Ventas',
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

  describe('calcularComisiones', () => {
    it('debe calcular correctamente comisiones fijas', async () => {
      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.FIJA,
          concepto: 'Bono por metas Q3',
          valorFijo: 500000,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      expect(resultado.empleadoId).toBe('1');
      expect(resultado.comisiones[TipoComision.FIJA].cantidad).toBe(1);
      expect(resultado.comisiones[TipoComision.FIJA].valorTotal).toBe(500000);
      expect(resultado.totalComisiones).toBe(500000);
      expect(resultado.retencionFuente).toBe(50000); // 10% de 500,000
      expect(resultado.valorNeto).toBe(450000);
    });

    it('debe calcular correctamente comisiones porcentuales', async () => {
      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.PORCENTUAL,
          concepto: 'Comisión por ventas',
          baseCalculo: 10000000,
          porcentaje: 5,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      expect(resultado.comisiones[TipoComision.PORCENTUAL].cantidad).toBe(1);
      expect(resultado.comisiones[TipoComision.PORCENTUAL].valorTotal).toBe(500000); // 10,000,000 * 5%
      expect(resultado.totalComisiones).toBe(500000);
      expect(resultado.retencionFuente).toBe(50000);
    });

    it('debe calcular correctamente comisiones escalonadas', async () => {
      const escalones: EscalonComision[] = [
        { desde: 0, hasta: 5000000, porcentaje: 3 },
        { desde: 5000001, hasta: 10000000, porcentaje: 5 },
        { desde: 10000001, porcentaje: 7 }
      ];

      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.ESCALONADA,
          concepto: 'Comisión escalonada por ventas',
          baseCalculo: 12000000,
          escalones,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      // Cálculo esperado:
      // Primeros 5M: 5,000,000 * 3% = 150,000
      // Siguientes 5M: 5,000,000 * 5% = 250,000
      // Exceso 2M: 2,000,000 * 7% = 140,000
      // Total: 540,000 (con precisión financiera)
      expect(resultado.comisiones[TipoComision.ESCALONADA].valorTotal).toBeCloseTo(540000, 0);
      expect(resultado.totalComisiones).toBeCloseTo(540000, 0);
    });

    it('debe calcular correctamente comisiones mixtas', async () => {
      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.MIXTA,
          concepto: 'Comisión mixta proyecto X',
          valorFijo: 200000,
          baseCalculo: 8000000,
          porcentaje: 2.5,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      // Esperado: 200,000 (fijo) + 200,000 (porcentual) = 400,000
      expect(resultado.comisiones[TipoComision.MIXTA].valorTotal).toBe(400000);
      expect(resultado.totalComisiones).toBe(400000);
    });

    it('debe procesar múltiples tipos de comisiones', async () => {
      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.FIJA,
          concepto: 'Bono fijo',
          valorFijo: 300000,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '2',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.PORCENTUAL,
          concepto: 'Comisión ventas',
          baseCalculo: 5000000,
          porcentaje: 4,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      expect(resultado.totalComisiones).toBe(500000); // 300,000 + 200,000
      expect(resultado.comisiones[TipoComision.FIJA].valorTotal).toBe(300000);
      expect(resultado.comisiones[TipoComision.PORCENTUAL].valorTotal).toBe(200000);
    });

    it('debe filtrar registros fuera del período', async () => {
      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-08-01'),
            fechaFin: new Date('2024-08-31')
          },
          tipo: TipoComision.FIJA,
          concepto: 'Comisión agosto',
          valorFijo: 200000,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '2',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.FIJA,
          concepto: 'Comisión septiembre',
          valorFijo: 300000,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      expect(resultado.totalComisiones).toBe(300000);
      expect(resultado.detalles.registrosProcesados).toBe(1);
    });

    it('debe filtrar registros rechazados', async () => {
      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.FIJA,
          concepto: 'Comisión rechazada',
          valorFijo: 500000,
          estado: 'RECHAZADA',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: '2',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.FIJA,
          concepto: 'Comisión aprobada',
          valorFijo: 300000,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      expect(resultado.totalComisiones).toBe(300000);
      expect(resultado.detalles.registrosProcesados).toBe(1);
    });

    it('debe retornar cero si no hay registros válidos', async () => {
      const registros: RegistroComision[] = [];
      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      expect(resultado.totalComisiones).toBe(0);
      expect(resultado.valorNeto).toBe(0);
      expect(resultado.detalles.registrosProcesados).toBe(0);
      expect(resultado.detalles.observaciones).toBe('No hay registros de comisiones para procesar');
    });

    it('debe manejar comisiones con bonos en escalones', async () => {
      const escalones: EscalonComision[] = [
        { desde: 0, hasta: 10000000, porcentaje: 2 },
        { desde: 10000001, porcentaje: 3, bono: 50000 }
      ];

      const registros: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: {
            fechaInicio: new Date('2024-09-01'),
            fechaFin: new Date('2024-09-30')
          },
          tipo: TipoComision.ESCALONADA,
          concepto: 'Comisión con bono',
          baseCalculo: 12000000,
          escalones,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const periodo = {
        fechaInicio: new Date('2024-09-01'),
        fechaFin: new Date('2024-09-30')
      };

      const resultado = await agente.calcularComisiones(empleado, registros, periodo, configuracionLegal);

      // Esperado: 10M * 2% = 200,000 + 2M * 3% = 60,000 + bono 50,000 = 310,000
      expect(resultado.comisiones[TipoComision.ESCALONADA].valorTotal).toBeCloseTo(310000, 0);
    });
  });

  describe('registrarComision', () => {
    it('debe registrar comisión fija correctamente', async () => {
      const comision = {
        empleadoId: '1',
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        tipo: TipoComision.FIJA,
        concepto: 'Bono por rendimiento',
        valorFijo: 250000
      };

      const resultado = await agente.registrarComision(comision);

      expect(resultado.empleadoId).toBe('1');
      expect(resultado.tipo).toBe(TipoComision.FIJA);
      expect(resultado.valorFijo).toBe(250000);
      expect(resultado.estado).toBe('PENDIENTE');
      expect(resultado.id).toMatch(/^com-\d+-[a-z0-9]+$/);
    });

    it('debe registrar comisión porcentual correctamente', async () => {
      const comision = {
        empleadoId: '1',
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        tipo: TipoComision.PORCENTUAL,
        concepto: 'Comisión por ventas',
        baseCalculo: 5000000,
        porcentaje: 3
      };

      const resultado = await agente.registrarComision(comision);

      expect(resultado.empleadoId).toBe('1');
      expect(resultado.tipo).toBe(TipoComision.PORCENTUAL);
      expect(resultado.baseCalculo).toBe(5000000);
      expect(resultado.porcentaje).toBe(3);
    });

    it('debe lanzar error para comisión fija sin valor fijo', async () => {
      const comision = {
        empleadoId: '1',
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        tipo: TipoComision.FIJA,
        concepto: 'Comisión inválida'
      };

      await expect(agente.registrarComision(comision))
        .rejects.toThrow('Datos inválidos para el tipo de comisión especificado');
    });

    it('debe lanzar error para comisión porcentual sin base y porcentaje', async () => {
      const comision = {
        empleadoId: '1',
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        tipo: TipoComision.PORCENTUAL,
        concepto: 'Comisión inválida',
        baseCalculo: 5000000
      };

      await expect(agente.registrarComision(comision))
        .rejects.toThrow('Datos inválidos para el tipo de comisión especificado');
    });

    it('debe lanzar error para porcentaje mayor a 100', async () => {
      const comision = {
        empleadoId: '1',
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        tipo: TipoComision.PORCENTUAL,
        concepto: 'Comisión con porcentaje inválido',
        baseCalculo: 5000000,
        porcentaje: 150
      };

      await expect(agente.registrarComision(comision))
        .rejects.toThrow('Datos inválidos para el tipo de comisión especificado');
    });
  });

  describe('aprobarComision', () => {
    it('debe aprobar comisión pendiente', async () => {
      const comisionId = 'com-1234567890-abcdef';
      const aprobadoPor = 'Gerente de Ventas';

      // Simulamos que la comisión existe (en producción buscaría en BD)
      jest.spyOn(agente as any, 'buscarComisionPorId').mockReturnValue({
        id: comisionId,
        empleadoId: '1',
        estado: 'PENDIENTE',
        tipo: TipoComision.FIJA,
        concepto: 'Comisión por ventas',
        valorFijo: 100000,
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const resultado = await agente.aprobarComision(comisionId, aprobadoPor);

      expect(resultado.estado).toBe('APROBADA');
      expect(resultado.aprobadoPor).toBe(aprobadoPor);
    });

    it('debe lanzar error si comisión no existe', async () => {
      jest.spyOn(agente as any, 'buscarComisionPorId').mockReturnValue(null);

      await expect(agente.aprobarComision('com-inexistente', 'Gerente'))
        .rejects.toThrow('Comisión com-inexistente no encontrada');
    });

    it('debe lanzar error si comisión no está pendiente', async () => {
      const comisionId = 'com-1234567890-abcdef';

      jest.spyOn(agente as any, 'buscarComisionPorId').mockReturnValue({
        id: comisionId,
        estado: 'APROBADA',
        tipo: TipoComision.FIJA,
        concepto: 'Comisión ya aprobada',
        valorFijo: 100000,
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await expect(agente.aprobarComision(comisionId, 'Gerente'))
        .rejects.toThrow('La comisión com-1234567890-abcdef no está en estado PENDIENTE');
    });
  });

  describe('rechazarComision', () => {
    it('debe rechazar comisión pendiente', async () => {
      const comisionId = 'com-1234567890-abcdef';
      const rechazadoPor = 'Gerente de Ventas';
      const motivo = 'No se cumplieron las metas establecidas';

      jest.spyOn(agente as any, 'buscarComisionPorId').mockReturnValue({
        id: comisionId,
        empleadoId: '1',
        estado: 'PENDIENTE',
        tipo: TipoComision.FIJA,
        concepto: 'Comisión por ventas',
        valorFijo: 100000,
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        createdAt: new Date(),
        updatedAt: new Date()
      });

      const resultado = await agente.rechazarComision(comisionId, rechazadoPor, motivo);

      expect(resultado.estado).toBe('RECHAZADA');
      expect(resultado.aprobadoPor).toBe(rechazadoPor);
      expect(resultado.condiciones).toBe(motivo);
    });
  });

  describe('generarReportePeriodo', () => {
    it('debe generar reporte correctamente', () => {
      const resultados = [
        {
          empleadoId: '1',
          totalComisiones: 800000,
          comisiones: {
            [TipoComision.FIJA]: { cantidad: 1, valorTotal: 300000 },
            [TipoComision.PORCENTUAL]: { cantidad: 2, valorTotal: 500000 },
            [TipoComision.ESCALONADA]: { cantidad: 0, valorTotal: 0 },
            [TipoComision.MIXTA]: { cantidad: 0, valorTotal: 0 }
          },
          valorNeto: 720000,
          retencionFuente: 80000
        },
        {
          empleadoId: '2',
          totalComisiones: 600000,
          comisiones: {
            [TipoComision.FIJA]: { cantidad: 1, valorTotal: 200000 },
            [TipoComision.PORCENTUAL]: { cantidad: 1, valorTotal: 400000 },
            [TipoComision.ESCALONADA]: { cantidad: 0, valorTotal: 0 },
            [TipoComision.MIXTA]: { cantidad: 0, valorTotal: 0 }
          },
          valorNeto: 540000,
          retencionFuente: 60000
        }
      ] as any;

      const reporte = agente.generarReportePeriodo(resultados);

      expect(reporte.totalEmpleados).toBe(2);
      expect(reporte.totalComisiones).toBe(1400000);
      expect(reporte.totalRetencion).toBe(140000);
      expect(reporte.totalNeto).toBe(1260000);
      expect(reporte.promedioComisionesPorEmpleado).toBe(700000);

      // Verificar distribución por tipo
      expect(reporte.distribucionPorTipo[TipoComision.FIJA].totalEmpleados).toBe(2);
      expect(reporte.distribucionPorTipo[TipoComision.FIJA].totalValor).toBe(500000);
      expect(reporte.distribucionPorTipo[TipoComision.PORCENTUAL].totalValor).toBe(900000);

      // Verificar empleados con mayores comisiones
      expect(reporte.empleadosMayorComision[0].empleadoId).toBe('1');
      expect(reporte.empleadosMayorComision[0].totalComisiones).toBe(800000);
    });
  });

  describe('cálculos específicos', () => {
    it('debe calcular correctamente retención del 10%', () => {
      const agenteTest = new AgenteComisiones();
      const impuestos = (agenteTest as any).calcularRetencionFuente(1000000);

      expect(impuestos.retencionCalculada).toBe(100000);
      expect(impuestos.baseGravable).toBe(1000000);
      expect(impuestos.porcentajeAplicado).toBe(10);
    });

    it('debe calcular correctamente comisión escalonada compleja', () => {
      const agenteTest = new AgenteComisiones();
      const baseCalculo = 25000000;
      const escalones: EscalonComision[] = [
        { desde: 0, hasta: 5000000, porcentaje: 2 },
        { desde: 5000001, hasta: 15000000, porcentaje: 4 },
        { desde: 15000001, hasta: 25000000, porcentaje: 6 },
        { desde: 25000001, porcentaje: 8 }
      ];

      const valor = (agenteTest as any).calcularComisionEscalonada(baseCalculo, escalones);

      // Cálculo: 5M*2% + 10M*4% + 10M*6% = 100,000 + 400,000 + 600,000 = 1,100,000
      expect(valor).toBeCloseTo(1100000, 0);
    });

    it('debe calcular comisión mixta solo con parte fija', () => {
      const agenteTest = new AgenteComisiones();
      const registro: RegistroComision = {
        id: '1',
        empleadoId: '1',
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        tipo: TipoComision.MIXTA,
        concepto: 'Solo parte fija',
        valorFijo: 150000,
        estado: 'APROBADA',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const valor = (agenteTest as any).calcularComisionMixta(registro);
      expect(valor).toBe(150000);
    });

    it('debe calcular comisión mixta solo con parte porcentual', () => {
      const agenteTest = new AgenteComisiones();
      const registro: RegistroComision = {
        id: '1',
        empleadoId: '1',
        periodo: {
          fechaInicio: new Date('2024-09-01'),
          fechaFin: new Date('2024-09-30')
        },
        tipo: TipoComision.MIXTA,
        concepto: 'Solo parte porcentual',
        baseCalculo: 8000000,
        porcentaje: 2.5,
        estado: 'APROBADA',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const valor = (agenteTest as any).calcularComisionMixta(registro);
      expect(valor).toBeCloseTo(200000, 2); // 8,000,000 * 2.5%
    });
  });
});