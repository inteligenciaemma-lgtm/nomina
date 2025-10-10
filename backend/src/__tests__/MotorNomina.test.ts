import { MotorNomina } from '../MotorNomina';
import { Empleado, PeriodoNomina, ConfiguracionLegal, RegistroHorasExtras, RegistroComision } from '../types/nomina.types';
import { TipoHoraExtra, TipoComision } from '../types/nomina.types';

describe('MotorNomina', () => {
  let motor: MotorNomina;
  let empleado: Empleado;
  let periodo: PeriodoNomina;
  let configuracionLegal: ConfiguracionLegal;

  beforeEach(() => {
    motor = new MotorNomina({
      usarFormulasPersonalizadas: true,
      validarLimitesLegales: true,
      calcularPrestacionesAutomaticamente: true,
      aplicarRedondeos: true,
      precision: 2,
      modoDebug: false,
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

    periodo = {
      id: '2024-01',
      año: 2024,
      mes: 1,
      tipo: 'MENSUAL',
      fechaInicio: new Date('2024-01-01'),
      fechaFin: new Date('2024-01-31'),
      fechaPago: new Date('2024-01-31'),
      estado: 'PROCESADA',
      totalDevengado: 0,
      totalDeducciones: 0,
      totalNeto: 0,
      procesadoPor: 'system',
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

  describe('calcularNominaCompleta', () => {
    it('debe calcular nómina básica sin horas extras ni comisiones', async () => {
      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal
      );

      expect(resultado).toHaveProperty('liquidacion');
      expect(resultado).toHaveProperty('logs');
      expect(resultado).toHaveProperty('tiempoTotal');
      expect(resultado).toHaveProperty('resumen');

      // Verificar estructura de liquidación
      expect(resultado.liquidacion).toHaveProperty('empleado');
      expect(resultado.liquidacion).toHaveProperty('periodo');
      expect(resultado.liquidacion).toHaveProperty('devengados');
      expect(resultado.liquidacion).toHaveProperty('deducciones');
      expect(resultado.liquidacion).toHaveProperty('aportes');
      expect(resultado.liquidacion).toHaveProperty('prestaciones');
      expect(resultado.liquidacion).toHaveProperty('netoAPagar');

      // Verificar resumen
      expect(resultado.resumen.totalDevengado).toBeGreaterThan(0);
      expect(resultado.resumen.netoAPagar).toBeGreaterThan(0);
      expect(resultado.resumen.costoTotalEmpresa).toBeGreaterThan(resultado.resumen.netoAPagar);

      // Verificar que el salario base coincide
      expect(resultado.liquidacion.salarioBase).toBe(empleado.salarioBase);
    });

    it('debe incluir auxilio de transporte para salarios bajos', async () => {
      const empleadoBajoSalario: Empleado = {
        ...empleado,
        salarioBase: 2000000 // Por debajo del tope (2 SMLV 2025 = 2,923,000)
      };

      const resultado = await motor.calcularNominaCompleta(
        empleadoBajoSalario,
        periodo,
        configuracionLegal
      );

      expect(resultado.liquidacion.devengados.auxilioTransporte).toBe(200000);
    });

    it('debe excluir auxilio de transporte para salarios altos', async () => {
      const empleadoAltoSalario: Empleado = {
        ...empleado,
        salarioBase: 5000000 // Por encima del tope
      };

      const resultado = await motor.calcularNominaCompleta(
        empleadoAltoSalario,
        periodo,
        configuracionLegal
      );

      expect(resultado.liquidacion.devengados.auxilioTransporte).toBe(0);
    });

    it('debe calcular correctamente con horas extras', async () => {
      const horasExtras: RegistroHorasExtras[] = [
        {
          id: '1',
          empleadoId: '1',
          fecha: new Date('2024-01-15'),
          tipo: TipoHoraExtra.DIURNA,
          cantidad: 8,
          descripcion: 'Horas extras proyecto X',
          aprobadoPor: 'manager',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal,
        { horasExtras }
      );

      expect(resultado.liquidacion.devengados.horasExtras.totalHorasExtras).toBe(8);
      expect(resultado.liquidacion.devengados.horasExtras.totalHorasExtras).toBeGreaterThan(0);
      expect(resultado.resumen.totalDevengado).toBeGreaterThan(empleado.salarioBase + 100000);
    });

    it('debe calcular correctamente con comisiones', async () => {
      const comisiones: RegistroComision[] = [
        {
          id: '1',
          empleadoId: '1',
          periodo: { fechaInicio: new Date('2024-01-01'), fechaFin: new Date('2024-01-31') },
          tipo: TipoComision.PORCENTUAL,
          concepto: 'Comisión ventas',
          baseCalculo: 10000000,
          porcentaje: 5,
          estado: 'APROBADA',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal,
        { comisiones }
      );

      expect(resultado.liquidacion.devengados.comisiones).toBe(500000);
    });

    it('debe calcular correctamente con rentas exentas', async () => {
      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal,
        { rentasExentas: 1000000 }
      );

      // Verificar que se aplicaron las rentas exentas en el cálculo de retención
      expect(resultado.liquidacion.deducciones.retencionFuente.retencionFinal).toBeGreaterThanOrEqual(0);
    });

    it('debe aplicar deducciones correctamente', async () => {
      const deducciones = {
        dependientes: 500000,
        pagosSalud: 300000,
        interesesVivienda: 800000
      };

      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal,
        { deducciones }
      );

      expect(resultado.liquidacion.deducciones.retencionFuente.deducciones.dependientes).toBe(300000);
      expect(resultado.liquidacion.deducciones.retencionFuente.deducciones.salud).toBe(300000);
      expect(resultado.liquidacion.deducciones.retencionFuente.deducciones.interesesVivienda).toBe(800000);
    });

    it('debe generar logs de auditoría', async () => {
      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal
      );

      expect(resultado.logs.length).toBeGreaterThan(0);
      expect(resultado.logs[0]).toHaveProperty('id');
      expect(resultado.logs[0]).toHaveProperty('agente');
      expect(resultado.logs[0]).toHaveProperty('concepto');
      expect(resultado.logs[0]).toHaveProperty('timestamp');

      // Verificar que todos los agentes generaron logs
      const agentes = resultado.logs.map(log => log.agente);
      expect(agentes).toContain('AgenteSalarioBase');
      expect(agentes).toContain('AgenteHorasExtras');
      expect(agentes).toContain('AgenteComisiones');
      expect(agentes).toContain('AgenteSeguridadSocial');
      expect(agentes).toContain('AgenteRetenciones');
      expect(agentes).toContain('AgentePrestaciones');
    });

    it('debe manejar empleados inactivos', async () => {
      const empleadoInactivo: Empleado = {
        ...empleado,
        activo: false
      };

      await expect(motor.calcularNominaCompleta(
        empleadoInactivo,
        periodo,
        configuracionLegal
      )).rejects.toThrow('no está activo');
    });

    it('debe validar datos requeridos', async () => {
      await expect(motor.calcularNominaCompleta(
        null as any,
        periodo,
        configuracionLegal
      )).rejects.toThrow('El empleado es requerido');

      await expect(motor.calcularNominaCompleta(
        empleado,
        null as any,
        configuracionLegal
      )).rejects.toThrow('El período de nómina es requerido');

      await expect(motor.calcularNominaCompleta(
        empleado,
        periodo,
        null as any
      )).rejects.toThrow('La configuración legal es requerida');
    });
  });

  describe('calcularNominaLote', () => {
    it('debe calcular nómina para múltiples empleados', async () => {
      const empleados: Empleado[] = [
        empleado,
        {
          ...empleado,
          id: '2',
          identificacion: '987654321',
          nombres: 'María',
          apellidos: 'García',
          salarioBase: 4000000
        },
        {
          ...empleado,
          id: '3',
          identificacion: '456789123',
          nombres: 'Carlos',
          apellidos: 'López',
          salarioBase: 2500000
        }
      ];

      const resultado = await motor.calcularNominaLote(
        empleados,
        periodo,
        configuracionLegal
      );

      expect(resultado.liquidaciones.length).toBe(3);
      expect(resultado.resumenGeneral.totalEmpleados).toBe(3);
      expect(resultado.resumenGeneral.totalDevengado).toBeGreaterThan(0);
      expect(resultado.resumenGeneral.totalNetoAPagar).toBeGreaterThan(0);
      expect(resultado.errores.length).toBe(0);

      // Verificar que cada liquidación tiene la estructura correcta
      resultado.liquidaciones.forEach(liqu => {
        expect(liqu.liquidacion).toHaveProperty('empleado');
        expect(liqu.liquidacion).toHaveProperty('netoAPagar');
        expect(liqu.resumen).toHaveProperty('totalDevengado');
      });
    });

    it('debe manejar errores en procesamiento por lote', async () => {
      const empleados: Empleado[] = [
        empleado,
        {
          ...empleado,
          id: '2',
          activo: false // Este empleado generará error
        },
        {
          ...empleado,
          id: '3',
          salarioBase: 4000000
        }
      ];

      const resultado = await motor.calcularNominaLote(
        empleados,
        periodo,
        configuracionLegal
      );

      expect(resultado.liquidaciones.length).toBe(2); // Solo 2 empleados procesados exitosamente
      expect(resultado.errores.length).toBe(1);
      expect(resultado.errores[0].empleadoId).toBe('2');
      expect(resultado.errores[0].error).toContain('no está activo');
    });

    it('debe manejar datos adicionales por empleado', async () => {
      const empleados: Empleado[] = [empleado, { ...empleado, id: '2', salarioBase: 4000000 }];

      const datosAdicionales = {
        '1': { rentasExentas: 500000 },
        '2': { horasExtras: [{ tipo: TipoHoraExtra.DIURNA, cantidad: 4 }] as any }
      };

      const resultado = await motor.calcularNominaLote(
        empleados,
        periodo,
        configuracionLegal,
        datosAdicionales
      );

      expect(resultado.liquidaciones.length).toBe(2);

      // El primer empleado debe tener rentas exentas aplicadas
      expect(resultado.liquidaciones[0].liquidacion.deducciones.retencionFuente.baseCalculo)
        .toBeLessThan(resultado.liquidaciones[0].liquidacion.devengados.totalDevengado);
    });
  });

  describe('validaciones y consistencia', () => {
    it('debe validar consistencia de liquidación', async () => {
      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal
      );

      // El neto a pagar debe ser igual a devengados - deducciones
      const netoCalculado = resultado.resumen.totalDevengado - resultado.resumen.totalDeducciones;
      expect(resultado.liquidacion.netoAPagar).toBeCloseTo(netoCalculado, 0);

      // El costo total debe incluir aportes patronales
      expect(resultado.resumen.costoTotalEmpresa).toBeGreaterThan(resultado.resumen.netoAPagar);
    });

    it('debe generar reporte de rendimiento', async () => {
      // Realizar algunos cálculos para generar logs
      await motor.calcularNominaCompleta(empleado, periodo, configuracionLegal);
      await motor.calcularNominaCompleta({ ...empleado, id: '2' }, periodo, configuracionLegal);

      const reporte = motor.generarReporteRendimiento();

      expect(reporte).toHaveProperty('totalCalculos');
      expect(reporte).toHaveProperty('tiempoPromedio');
      expect(reporte).toHaveProperty('agentes');
      expect(reporte.totalCalculos).toBeGreaterThan(0);
      expect(Object.keys(reporte.agentes).length).toBeGreaterThan(0);
    });

    it('debe permitir configuración personalizada', async () => {
      const motorSinValidacion = new MotorNomina({
        validarLimitesLegales: false,
        aplicarRedondeos: false,
        modoDebug: true
      });

      const resultado = await motorSinValidacion.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal
      );

      expect(resultado.liquidacion).toBeDefined();
      expect(motorSinValidacion.obtenerConfiguracion().validarLimitesLegales).toBe(false);
    });

    it('debe manejar días no trabajados (vacaciones, incapacidad)', async () => {
      const datosAdicionales = {
        diasVacaciones: 5,
        diasIncapacidad: 3,
        diasLicencia: 2
      };

      const resultado = await motor.calcularNominaCompleta(
        empleado,
        periodo,
        configuracionLegal,
        datosAdicionales
      );

      // Las prestaciones deben calcularse con días trabajados reducidos
      console.log('Estructura de prestaciones:', JSON.stringify(resultado.liquidacion.prestaciones, null, 2));
      expect(resultado.liquidacion.prestaciones.diasTrabajados).toBe(20); // 30 - 5 - 3 - 2
    });
  });

  describe('casos límite y edge cases', () => {
    it('debe manejar salario mínimo exacto', async () => {
      const empleadoSalarioMinimo: Empleado = {
        ...empleado,
        salarioBase: configuracionLegal.SMLV_2025
      };

      const resultado = await motor.calcularNominaCompleta(
        empleadoSalarioMinimo,
        periodo,
        configuracionLegal
      );

      expect(resultado.liquidacion.devengados.auxilioTransporte).toBe(200000);
      expect(resultado.resumen.netoAPagar).toBeGreaterThan(0);
    });

    it('debe manejar salario alto (con tope SMLV)', async () => {
      const empleadoSalarioAlto: Empleado = {
        ...empleado,
        salarioBase: 50000000 // Por encima del tope de 25 SMLV
      };

      const resultado = await motor.calcularNominaCompleta(
        empleadoSalarioAlto,
        periodo,
        configuracionLegal
      );

      // La seguridad social debe aplicar el tope
      const topeEsperado = 25 * configuracionLegal.SMLV_2025;
      expect(resultado.liquidacion.deducciones.seguridadSocial.salud.baseCalculo).toBe(topeEsperado);
      expect(resultado.liquidacion.deducciones.seguridadSocial.pension.baseCalculo).toBe(topeEsperado);
    });

    it('debe procesar lote vacío', async () => {
      const resultado = await motor.calcularNominaLote([], periodo, configuracionLegal);

      expect(resultado.liquidaciones.length).toBe(0);
      expect(resultado.resumenGeneral.totalEmpleados).toBe(0);
      expect(resultado.resumenGeneral.totalDevengado).toBe(0);
      expect(resultado.errores.length).toBe(0);
    });

    it('debe limpiar logs correctamente', async () => {
      await motor.calcularNominaCompleta(empleado, periodo, configuracionLegal);
      expect(motor.obtenerLogsCalculo().length).toBeGreaterThan(0);

      motor.limpiarLogs();
      expect(motor.obtenerLogsCalculo().length).toBe(0);
    });
  });
});