import { AgentePrestaciones } from '../AgentePrestaciones';
import { Empleado, ConfiguracionLegal, CalculoPrestaciones } from '../../types/nomina.types';

describe('AgentePrestaciones', () => {
  let agente: AgentePrestaciones;
  let empleado: Empleado;
  let configuracionLegal: ConfiguracionLegal;

  beforeEach(() => {
    agente = new AgentePrestaciones({
      redondearValores: true,
      incluirAuxilioTransporte: false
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

  describe('calcularPrestaciones', () => {
    it('debe calcular correctamente prestaciones para 30 días', async () => {
      const diasTrabajados = 30;
      const resultado = await agente.calcularPrestaciones(empleado, diasTrabajados, undefined, configuracionLegal);

      expect(resultado.diasTrabajados).toBe(30);
      expect(resultado.salarioPromedio).toBe(3000000);

      // Cesantías: 3,000,000 * (1/12) / 30 * 30 = 250,000
      expect(resultado.cesantias).toBe(250000);

      // Intereses: 250,000 * 12% / 365 * 30 ≈ 2,466
      expect(resultado.interesesCesantias).toBeCloseTo(2466, 0);

      // Prima: 3,000,000 * (1/12) / 30 * 30 = 250,000
      expect(resultado.primaServicios).toBe(250000);

      // Vacaciones: 2,923,000 * (15/360) = 121,791.67 (con tope legal de 2 SMLV)
      expect(resultado.vacaciones).toBeCloseTo(121791.67, 0);
    });

    it('debe calcular correctamente prestaciones para 15 días (medio mes)', async () => {
      const diasTrabajados = 15;
      const resultado = await agente.calcularPrestaciones(empleado, diasTrabajados, undefined, configuracionLegal);

      expect(resultado.diasTrabajados).toBe(15);

      // Cesantías: 3,000,000 * (1/12) / 30 * 15 = 125,000
      expect(resultado.cesantias).toBe(125000);

      // Prima: 3,000,000 * (1/12) / 30 * 15 = 125,000
      expect(resultado.primaServicios).toBe(125000);

      // Vacaciones: 2,923,000 * (15/360) * (15/30) = 60,895.83 (con tope legal de 2 SMLV)
      expect(resultado.vacaciones).toBeCloseTo(60895.83, 0);
    });

    it('debe calcular correctamente para empleado con salario alto (tope en vacaciones)', async () => {
      const empleadoAltoSalario: Empleado = {
        ...empleado,
        salarioBase: 5000000 // Supera el tope de 2 SMLV para vacaciones (2*1,461,500 = 2,923,000)
      };

      const diasTrabajados = 30;
      const resultado = await agente.calcularPrestaciones(empleadoAltoSalario, diasTrabajados, undefined, configuracionLegal);

      // Cesantías, intereses y prima usan salario completo
      expect(resultado.cesantias).toBeCloseTo(416667, 0); // 5M * (1/12)
      expect(resultado.primaServicios).toBeCloseTo(416667, 0); // 5M * (1/12)

      // Vacaciones usan tope de 2 SMLV (2,923,000)
      const topeVacaciones = 2923000;
      const vacacionesEsperadas = topeVacaciones * (15/360); // 15/360 = 4.166...%
      expect(resultado.vacaciones).toBeCloseTo(vacacionesEsperadas, 0);
    });

    it('debe usar salario promedio cuando se proporciona', async () => {
      const diasTrabajados = 30;
      const salarioPromedio = 3500000;
      const agentePromedio = new AgentePrestaciones({
        usarSalarioPromedio: true
      });
      const resultado = await agentePromedio.calcularPrestaciones(empleado, diasTrabajados, salarioPromedio, configuracionLegal);

      expect(resultado.salarioPromedio).toBe(3500000);

      // Cesantías: 3,500,000 * (1/12) = 291,667
      expect(resultado.cesantias).toBeCloseTo(291667, 0);
    });

    it('debe lanzar error para días trabajados inválidos', async () => {
      await expect(agente.calcularPrestaciones(empleado, 0, undefined, configuracionLegal))
        .rejects.toThrow('Datos inválidos para cálculo de prestaciones');

      await expect(agente.calcularPrestaciones(empleado, -5, undefined, configuracionLegal))
        .rejects.toThrow('Datos inválidos para cálculo de prestaciones');
    });

    it('debe lanzar error para empleado inválido', async () => {
      const empleadoInvalido: Empleado = { ...empleado, salarioBase: 0 };

      await expect(agente.calcularPrestaciones(empleadoInvalido, 30, undefined, configuracionLegal))
        .rejects.toThrow('Datos inválidos para cálculo de prestaciones');
    });
  });

  describe('calcularPrestacionesAcumuladas', () => {
    it('debe calcular prestaciones para un período completo', async () => {
      const fechaInicio = new Date('2024-01-01');
      const fechaFin = new Date('2024-01-31');

      const resultado = await agente.calcularPrestacionesAcumuladas(
        empleado,
        fechaInicio,
        fechaFin,
        configuracionLegal
      );

      expect(resultado.periodo.fechaInicio).toEqual(fechaInicio);
      expect(resultado.periodo.fechaFin).toEqual(fechaFin);
      expect(resultado.diasTrabajados).toBe(30); // 30 días de enero (1 al 31 inclusive)

      // Verificar que las prestaciones se calculen correctamente
      expect(resultado.prestaciones.cesantias).toBeGreaterThan(0);
      expect(resultado.prestaciones.primaServicios).toBeGreaterThan(0);
      expect(resultado.prestaciones.vacaciones).toBeGreaterThan(0);

      // Verificar detalle por mes
      expect(resultado.detallePorMes).toHaveLength(1);
      expect(resultado.detallePorMes[0].mes).toBe(0); // Enero
      expect(resultado.detallePorMes[0].anio).toBe(2024);
    });

    it('debe calcular prestaciones para múltiples meses', async () => {
      const fechaInicio = new Date('2024-01-01');
      const fechaFin = new Date('2024-03-31');

      const resultado = await agente.calcularPrestacionesAcumuladas(
        empleado,
        fechaInicio,
        fechaFin,
        configuracionLegal
      );

      expect(resultado.diasTrabajados).toBeGreaterThanOrEqual(90); // ~90 días (enero 31, febrero 29, marzo 31 = 91)
      expect(resultado.detallePorMes).toHaveLength(3); // Enero, Febrero, Marzo

      // Verificar que cada mes tenga cálculos
      resultado.detallePorMes.forEach(mes => {
        expect(mes.cesantias).toBeGreaterThan(0);
        expect(mes.prima).toBeGreaterThan(0);
        expect(mes.vacaciones).toBeGreaterThan(0);
      });
    });
  });

  describe('calcularLiquidacionRetiro', () => {
    it('debe calcular liquidación por retiro correctamente', async () => {
      const fechaRetiro = new Date('2024-12-31');
      const ultimaFechaLiquidacion = new Date('2024-09-30');

      const resultado = await agente.calcularLiquidacionRetiro(
        empleado,
        fechaRetiro,
        ultimaFechaLiquidacion,
        configuracionLegal
      );

      expect(resultado.fechaRetiro).toEqual(fechaRetiro);
      expect(resultado.diasTrabajadosUltimoPeriodo).toBeGreaterThan(90); // ~3 meses
      expect(resultado.totalPrestacionesPeriodo).toBeGreaterThan(0);
      expect(resultado.observaciones).toHaveLength(3);
      expect(resultado.observaciones[0]).toContain('Liquidación por retiro');
    });

    it('debe lanzar error para período insuficiente', async () => {
      const agenteEstricto = new AgentePrestaciones({
        mesesMinimoRetroactivo: 6
      });

      const fechaRetiro = new Date('2024-12-31');
      const ultimaFechaLiquidacion = new Date('2024-11-01'); // Solo 2 meses

      await expect(agenteEstricto.calcularLiquidacionRetiro(
        empleado,
        fechaRetiro,
        ultimaFechaLiquidacion,
        configuracionLegal
      )).rejects.toThrow('El período mínimo para liquidación es de 6 meses');
    });
  });

  describe('validarDatosPrestaciones', () => {
    it('debe validar datos correctos', () => {
      const validacion = agente.validarDatosPrestaciones(empleado, 30);

      expect(validacion.valido).toBe(true);
      expect(validacion.errores).toHaveLength(0);
    });

    it('debe detectar empleado sin ID', () => {
      const empleadoSinId: Empleado = { ...empleado, id: '' };
      const validacion = agente.validarDatosPrestaciones(empleadoSinId, 30);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('El empleado es requerido');
    });

    it('debe detectar salario inválido', () => {
      const empleadoSinSalario: Empleado = { ...empleado, salarioBase: 0 };
      const validacion = agente.validarDatosPrestaciones(empleadoSinSalario, 30);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('El salario base debe ser mayor a cero');
    });

    it('debe detectar días trabajados inválidos', () => {
      const validacionCero = agente.validarDatosPrestaciones(empleado, 0);
      expect(validacionCero.valido).toBe(false);
      expect(validacionCero.errores).toContain('Los días trabajados deben ser mayores a cero');

      const validacionExcesivo = agente.validarDatosPrestaciones(empleado, 400);
      expect(validacionExcesivo.valido).toBe(false);
      expect(validacionExcesivo.errores).toContain('Los días trabajados no pueden exceder un año');
    });

    it('debe detectar fechas inválidas', () => {
      const fechaInvalida = new Date('2021-01-01'); // Anterior a fecha de ingreso
      const validacion = agente.validarDatosPrestaciones(empleado, 30, fechaInvalida);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('La fecha de cálculo no puede ser anterior a la fecha de ingreso');
    });
  });

  describe('generarReportePrestaciones', () => {
    it('debe generar reporte correctamente', () => {
      const resultados = [
        {
          empleadoId: '1',
          empleadoNombre: 'Juan Pérez',
          prestaciones: {
            cesantias: 250000,
            interesesCesantias: 2500,
            primaServicios: 250000,
            vacaciones: 125000,
            diasTrabajados: 30,
            salarioPromedio: 3000000
          },
          fechaCalculo: new Date()
        },
        {
          empleadoId: '2',
          empleadoNombre: 'María García',
          prestaciones: {
            cesantias: 300000,
            interesesCesantias: 3000,
            primaServicios: 300000,
            vacaciones: 150000,
            diasTrabajados: 30,
            salarioPromedio: 3600000
          },
          fechaCalculo: new Date()
        }
      ];

      const reporte = agente.generarReportePrestaciones(resultados);

      expect(reporte.totalEmpleados).toBe(2);
      expect(reporte.totalCesantias).toBe(550000);
      expect(reporte.totalIntereses).toBe(5500);
      expect(reporte.totalPrimas).toBe(550000);
      expect(reporte.totalVacaciones).toBe(275000);
      expect(reporte.granTotalPrestaciones).toBe(1380500);

      // Verificar promedios
      expect(reporte.promedioPorEmpleado.cesantias).toBe(275000);
      expect(reporte.promedioPorEmpleado.primas).toBe(275000);

      // Verificar empleados con mayores cesantías
      expect(reporte.empleadosMayorCesantias[0].empleadoId).toBe('2');
      expect(reporte.empleadosMayorCesantias[0].cesantias).toBe(300000);
    });

    it('debe manejar reporte vacío', () => {
      const reporte = agente.generarReportePrestaciones([]);

      expect(reporte.totalEmpleados).toBe(0);
      expect(reporte.totalCesantias).toBe(0);
      expect(reporte.granTotalPrestaciones).toBe(0);
      expect(reporte.empleadosMayorCesantias).toHaveLength(0);
      expect(reporte.promedioPorEmpleado.cesantias).toBe(0);
    });
  });

  describe('cálculos específicos', () => {
    it('debe calcular cesantías correctamente', () => {
      const cesantias = (agente as any).calcularCesantias(3000000, 30);
      expect(cesantias).toBeCloseTo(250000, 0); // 3M * (1/12)
    });

    it('debe calcular intereses de cesantías correctamente', () => {
      const cesantias = 250000;
      const intereses = (agente as any).calcularInteresesCesantias(cesantias, 30);
      expect(intereses).toBeCloseTo(2466, 0); // 250K * 12% / 365 * 30
    });

    it('debe calcular prima de servicios correctamente', () => {
      const prima = (agente as any).calcularPrimaServicios(3000000, 30);
      expect(prima).toBeCloseTo(250000, 0); // 3M * (1/12)
    });

    it('debe calcular vacaciones correctamente', () => {
      const vacaciones = (agente as any).calcularVacaciones(3000000, 30);
      expect(vacaciones).toBeCloseTo(121791.67, 0); // 2.923M * (15/360) con tope legal
    });

    it('debe aplicar tope en vacaciones para salarios altos', () => {
      const salarioAlto = 5000000;
      const vacaciones = (agente as any).calcularVacaciones(salarioAlto, 30);

      // Tope: 2 * 1,461,500 = 2,923,000
      const topeEsperado = 2923000;
      const vacacionesEsperadas = topeEsperado * (15/360); // 15/360 = 4.166...%
      expect(vacaciones).toBeCloseTo(vacacionesEsperadas, 0);
    });

    it('debe calcular días trabajados en año correctamente', () => {
      const fechaIngreso = new Date('2024-01-01');
      const fechaCalculo = new Date('2024-06-30');

      const diasAnio = (agente as any).calcularDiasAnioTrabajados(fechaIngreso, 181, fechaCalculo);
      expect(diasAnio).toBe(181); // Menos de un año
    });

    it('debe limitar a 365 días para empleados con más de un año', () => {
      const fechaIngreso = new Date('2022-01-01');
      const fechaCalculo = new Date('2024-12-31');

      const diasAnio = (agente as any).calcularDiasAnioTrabajados(fechaIngreso, 400, fechaCalculo);
      expect(diasAnio).toBe(365); // Máximo 365 días
    });
  });

  describe('configuración', () => {
    it('debe permitir configuración sin redondeo', async () => {
      const agenteSinRedondeo = new AgentePrestaciones({
        redondearValores: false
      });

      const diasTrabajados = 30;
      const resultado = await agenteSinRedondeo.calcularPrestaciones(empleado, diasTrabajados, undefined, configuracionLegal);

      // Los valores deberían ser exactos sin redondeo
      expect(resultado.cesantias).toBe(250000); // 3M * (1/12)
    });

    it('debe permitir configurar inclusión de auxilio de transporte', () => {
      const agenteConTransporte = new AgentePrestaciones({
        incluirAuxilioTransporte: true
      });

      expect((agenteConTransporte as any).configuracion.incluirAuxilioTransporte).toBe(true);
    });

    it('debe permitir usar salario promedio', async () => {
      const agentePromedio = new AgentePrestaciones({
        usarSalarioPromedio: true
      });

      const diasTrabajados = 30;
      const salarioPromedio = 3200000;
      const resultado = await agentePromedio.calcularPrestaciones(empleado, diasTrabajados, salarioPromedio, configuracionLegal);

      expect(resultado.salarioPromedio).toBe(3200000);
    });
  });
});