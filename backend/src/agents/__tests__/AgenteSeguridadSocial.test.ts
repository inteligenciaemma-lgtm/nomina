import { AgenteSeguridadSocial } from '../AgenteSeguridadSocial';
import { Empleado, ConfiguracionLegal } from '../../types/nomina.types';

describe('AgenteSeguridadSocial', () => {
  let agente: AgenteSeguridadSocial;
  let empleado: Empleado;
  let configuracionLegal: ConfiguracionLegal;

  beforeEach(() => {
    agente = new AgenteSeguridadSocial({
      aplicarTopeSMLV: true,
      redondearValores: true,
      incluirFondoSolidaridad: true,
      incluirParafiscales: true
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

  describe('calcularSeguridadSocial', () => {
    it('debe calcular correctamente seguridad social para salario estándar', async () => {
      const salarioDevengado = 3000000;
      const resultado = await agente.calcularSeguridadSocial(empleado, salarioDevengado, configuracionLegal);

      // Verificar estructura del resultado
      expect(resultado).toHaveProperty('seguridadSocial');
      expect(resultado).toHaveProperty('parafiscales');
      expect(resultado).toHaveProperty('totalAportesEmpleado');
      expect(resultado).toHaveProperty('totalAportesEmpleador');
      expect(resultado).toHaveProperty('totalCotizacion');
      expect(resultado).toHaveProperty('detalles');

      // Verificar cálculo de salud
      expect(resultado.seguridadSocial.salud.baseCalculo).toBe(3000000);
      expect(resultado.seguridadSocial.salud.porcentajeEmpleador).toBe(12.5);
      expect(resultado.seguridadSocial.salud.porcentajeTrabajador).toBe(4);
      expect(resultado.seguridadSocial.salud.aporteEmpleador).toBe(375000); // 3M * 12.5%
      expect(resultado.seguridadSocial.salud.aporteTrabajador).toBe(120000); // 3M * 4%

      // Verificar cálculo de pensión
      expect(resultado.seguridadSocial.pension.baseCalculo).toBe(3000000);
      expect(resultado.seguridadSocial.pension.porcentajeEmpleador).toBe(16);
      expect(resultado.seguridadSocial.pension.porcentajeTrabajador).toBe(4);
      expect(resultado.seguridadSocial.pension.aporteEmpleador).toBe(480000); // 3M * 16%
      expect(resultado.seguridadSocial.pension.aporteTrabajador).toBe(150000); // 3M * 4% + 30K fondo solidaridad (1%)

      // Verificar cálculo de ARL
      expect(resultado.seguridadSocial.arl.baseCalculo).toBe(3000000);
      expect(resultado.seguridadSocial.arl.nivelRiesgo).toBe(2);
      expect(resultado.seguridadSocial.arl.porcentaje).toBeCloseTo(1.044, 3);
      expect(resultado.seguridadSocial.arl.aporteEmpleador).toBeCloseTo(31320, 0); // 3M * 1.044%

      // Verificar parafiscales
      expect(resultado.parafiscales).toBeDefined();
      expect(resultado.parafiscales!.sena.valor).toBe(60000); // 3M * 2%
      expect(resultado.parafiscales!.icbf.valor).toBe(90000); // 3M * 3%
      expect(resultado.parafiscales!.ccf.valor).toBe(120000); // 3M * 4%
      expect(resultado.parafiscales!.total).toBe(270000); // 60K + 90K + 120K

      // Verificar totales
      expect(resultado.totalAportesEmpleado).toBe(270000); // 120K (salud) + 150K (pensión con fondo)
      expect(resultado.totalAportesEmpleador).toBeCloseTo(886320, 0); // 375K + 480K + 31.32K
      expect(resultado.totalCotizacion).toBeCloseTo(1426320, 0); // 270K + 886.32K + 270K
    });

    it('debe aplicar tope SMLV para salarios altos', async () => {
      const empleadoAltoSalario: Empleado = {
        ...empleado,
        salarioBase: 50000000,
        nivelRiesgoARL: 3
      };

      const salarioDevengado = 50000000;
      const resultado = await agente.calcularSeguridadSocial(empleadoAltoSalario, salarioDevengado, configuracionLegal);

      // Tope: 25 * 1,461,500 = 36,537,500
      const topeEsperado = 25 * configuracionLegal.SMLV_2025;

      expect(resultado.seguridadSocial.salud.baseCalculo).toBe(topeEsperado);
      expect(resultado.seguridadSocial.pension.baseCalculo).toBe(topeEsperado);
      expect(resultado.seguridadSocial.arl.baseCalculo).toBe(topeEsperado);

      // Verificar que los cálculos usan el tope
      expect(resultado.seguridadSocial.salud.aporteEmpleador).toBeCloseTo(topeEsperado * 0.125, 0);
      expect(resultado.seguridadSocial.pension.aporteEmpleador).toBeCloseTo(topeEsperado * 0.16, 0);
    });

    it('debe calcular correctamente para cada nivel de riesgo ARL', async () => {
      const nivelesRiesgo = [1, 2, 3, 4, 5];
      const tarifasEsperadas = [0.522, 1.044, 2.436, 4.350, 6.960];

      for (let i = 0; i < nivelesRiesgo.length; i++) {
        const empleadoRiesgo: Empleado = {
          ...empleado,
          nivelRiesgoARL: nivelesRiesgo[i] as 1 | 2 | 3 | 4 | 5
        };

        const resultado = await agente.calcularSeguridadSocial(empleadoRiesgo, 3000000, configuracionLegal);

        expect(resultado.seguridadSocial.arl.nivelRiesgo).toBe(nivelesRiesgo[i]);
        expect(resultado.seguridadSocial.arl.porcentaje).toBeCloseTo(tarifasEsperadas[i], 3);

        const aporteEsperado = 3000000 * (tarifasEsperadas[i] / 100);
        expect(resultado.seguridadSocial.arl.aporteEmpleador).toBeCloseTo(aporteEsperado, 0);
      }
    });

    it('debe excluir aportes al SENA para aprendices', async () => {
      const empleadoAprendiz: Empleado = {
        ...empleado,
        tipoContrato: 'APRENDIZAJE'
      };

      const resultado = await agente.calcularSeguridadSocial(empleadoAprendiz, 3000000, configuracionLegal);

      expect(resultado.parafiscales!.sena.valor).toBe(0); // Exento para aprendices
      expect(resultado.parafiscales!.icbf.valor).toBe(90000); // 3M * 3% (no exento)
      expect(resultado.parafiscales!.ccf.valor).toBe(120000); // 3M * 4% (no exento)
      expect(resultado.parafiscales!.total).toBe(210000); // 0 + 90K + 120K
    });

    it('debe manejar configuración sin parafiscales', async () => {
      const agenteSinParafiscales = new AgenteSeguridadSocial({
        incluirParafiscales: false
      });

      const resultado = await agenteSinParafiscales.calcularSeguridadSocial(empleado, 3000000, configuracionLegal);

      expect(resultado.parafiscales).toBeUndefined();
      expect(resultado.totalCotizacion).toBe(resultado.totalAportesEmpleado + resultado.totalAportesEmpleador);
    });

    it('debe manejar configuración sin tope SMLV', async () => {
      const agenteSinTope = new AgenteSeguridadSocial({
        aplicarTopeSMLV: false
      });

      const salarioAlto = 50000000;
      const resultado = await agenteSinTope.calcularSeguridadSocial(empleado, salarioAlto, configuracionLegal);

      expect(resultado.seguridadSocial.salud.baseCalculo).toBe(salarioAlto);
      expect(resultado.seguridadSocial.pension.baseCalculo).toBe(salarioAlto);
      expect(resultado.seguridadSocial.arl.baseCalculo).toBe(salarioAlto);
    });

    it('debe calcular fondo de solidaridad para salarios altos', async () => {
      const empleadoSalarioAlto: Empleado = {
        ...empleado,
        salarioBase: 5000000 // Supera el mínimo de 34 UVT
      };

      const resultado = await agente.calcularSeguridadSocial(empleadoSalarioAlto, 5000000, configuracionLegal);

      expect(resultado.seguridadSocial.pension.fondoSolidaridad).toBeGreaterThan(0);
      expect(resultado.seguridadSocial.pension.aporteTrabajador).toBeGreaterThan(200000); // 4% base + fondo solidaridad
    });

    it('debe lanzar error para datos inválidos', async () => {
      await expect(agente.calcularSeguridadSocial(empleado, 0, configuracionLegal))
        .rejects.toThrow('Datos inválidos para cálculo de seguridad social');

      const empleadoSinRiesgo: Empleado = { ...empleado, nivelRiesgoARL: 0 as any };
      await expect(agente.calcularSeguridadSocial(empleadoSinRiesgo, 3000000, configuracionLegal))
        .rejects.toThrow('Datos inválidos para cálculo de seguridad social');
    });

    it('debe manejar redondeo configurable', async () => {
      const agenteSinRedondeo = new AgenteSeguridadSocial({
        redondearValores: false
      });

      const resultado = await agenteSinRedondeo.calcularSeguridadSocial(empleado, 3000000, configuracionLegal);

      // Los valores deberían ser exactos sin redondeo
      expect(resultado.seguridadSocial.salud.aporteEmpleador).toBe(375000); // Exacto
      expect(resultado.seguridadSocial.pension.aporteEmpleador).toBe(480000); // Exacto
    });
  });

  describe('validarDatosSeguridadSocial', () => {
    it('debe validar datos correctos', () => {
      const validacion = agente.validarDatosSeguridadSocial(empleado, 3000000);

      expect(validacion.valido).toBe(true);
      expect(validacion.errores).toHaveLength(0);
    });

    it('debe detectar empleado sin ID', () => {
      const empleadoSinId: Empleado = { ...empleado, id: '' };
      const validacion = agente.validarDatosSeguridadSocial(empleadoSinId, 3000000);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('El empleado es requerido');
    });

    it('debe detectar nivel de riesgo inválido', () => {
      const empleadoRiesgoInvalido: Empleado = { ...empleado, nivelRiesgoARL: 0 as any };
      const validacion = agente.validarDatosSeguridadSocial(empleadoRiesgoInvalido, 3000000);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('El nivel de riesgo ARL debe estar entre 1 y 5');
    });

    it('debe detectar salario base inválido', () => {
      const empleadoSinSalario: Empleado = { ...empleado, salarioBase: 0 };
      const validacion = agente.validarDatosSeguridadSocial(empleadoSinSalario, 3000000);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('El salario base debe ser mayor a cero');
    });

    it('debe detectar salario devengado inválido', () => {
      const validacionCero = agente.validarDatosSeguridadSocial(empleado, 0);
      expect(validacionCero.valido).toBe(false);
      expect(validacionCero.errores).toContain('El salario devengado debe ser mayor a cero');
    });
  });

  describe('cálculos específicos', () => {
    it('debe calcular base de cotización con tope correctamente', () => {
      const base = (agente as any).calcularBaseCotizacion(3000000, configuracionLegal);
      expect(base).toBe(3000000); // Sin tope

      const baseTope = (agente as any).calcularBaseCotizacion(50000000, configuracionLegal);
      const topeEsperado = 25 * configuracionLegal.SMLV_2025;
      expect(baseTope).toBe(topeEsperado);
    });

    it('debe calcular aporte de salud correctamente', () => {
      const salud = (agente as any).calcularAporteSalud(3000000);

      expect(salud.baseCalculo).toBe(3000000);
      expect(salud.porcentajeEmpleador).toBe(12.5);
      expect(salud.porcentajeTrabajador).toBe(4);
      expect(salud.aporteEmpleador).toBe(375000);
      expect(salud.aporteTrabajador).toBe(120000);
    });

    it('debe calcular aporte de pensión correctamente', () => {
      const pension = (agente as any).calcularAportePension(3000000, empleado);

      expect(pension.baseCalculo).toBe(3000000);
      expect(pension.porcentajeEmpleador).toBe(16);
      expect(pension.porcentajeTrabajador).toBe(4);
      expect(pension.aporteEmpleador).toBe(480000);
      expect(pension.aporteTrabajador).toBe(150000); // 4% base + fondo solidaridad
    });

    it('debe calcular aporte de ARL correctamente', () => {
      const arl = (agente as any).calcularAporteARL(3000000, 2);

      expect(arl.baseCalculo).toBe(3000000);
      expect(arl.nivelRiesgo).toBe(2);
      expect(arl.porcentaje).toBeCloseTo(1.044, 3);
      expect(arl.aporteEmpleador).toBeCloseTo(31320, 0);
    });

    it('debe calcular parafiscales correctamente', () => {
      const parafiscales = (agente as any).calcularParafiscales(3000000, empleado);

      expect(parafiscales.sena.valor).toBe(60000);
      expect(parafiscales.icbf.valor).toBe(90000);
      expect(parafiscales.ccf.valor).toBe(120000);
      expect(parafiscales.total).toBe(270000);
    });

    it('debe calcular fondo de solidaridad según rangos UVT', () => {
      // Por debajo del mínimo (34 UVT = 34 * 47065 = 1,600,210)
      const salarioBajo = 1500000;
      const fondoBajo = (agente as any).calcularFondoSolidaridad(salarioBajo, empleado);
      expect(fondoBajo).toBe(0);

      // Primer rango (34-68 UVT)
      const salarioMedio = 2000000;
      const fondoMedio = (agente as any).calcularFondoSolidaridad(salarioMedio, empleado);
      expect(fondoMedio).toBeCloseTo(20000, 0); // 2M * 1%

      // Segundo rango (68-102 UVT)
      const salarioAlto = 3500000;
      const fondoAlto = (agente as any).calcularFondoSolidaridad(salarioAlto, empleado);
      expect(fondoAlto).toBeCloseTo(42000, 0); // 3.5M * 1.2%
    });
  });

  describe('generarReporteSeguridadSocial', () => {
    it('debe generar reporte correctamente', () => {
      const resultados = [
        {
          empleadoId: '1',
          empleadoNombre: 'Juan Pérez',
          resultado: {
            seguridadSocial: {
              salud: { aporteTrabajador: 120000, aporteEmpleador: 375000 },
              pension: { aporteTrabajador: 120000, aporteEmpleador: 480000 },
              arl: { aporteEmpleador: 31320 }
            },
            parafiscales: { total: 270000 },
            totalAportesEmpleado: 240000,
            totalAportesEmpleador: 886320,
            totalCotizacion: 1156320
          } as any,
          fechaCalculo: new Date()
        },
        {
          empleadoId: '2',
          empleadoNombre: 'María García',
          resultado: {
            seguridadSocial: {
              salud: { aporteTrabajador: 160000, aporteEmpleador: 500000 },
              pension: { aporteTrabajador: 160000, aporteEmpleador: 640000 },
              arl: { aporteEmpleador: 41760 }
            },
            parafiscales: { total: 360000 },
            totalAportesEmpleado: 320000,
            totalAportesEmpleador: 1181760,
            totalCotizacion: 1537760
          } as any,
          fechaCalculo: new Date()
        }
      ];

      const reporte = agente.generarReporteSeguridadSocial(resultados);

      expect(reporte.totalEmpleados).toBe(2);
      expect(reporte.totalAportesEmpleado).toBe(560000); // 240K + 320K
      expect(reporte.totalAportesEmpleador).toBeCloseTo(2068080, 0); // 886.32K + 1,181.76K
      expect(reporte.totalParafiscales).toBe(630000); // 270K + 360K
      expect(reporte.granTotal).toBeCloseTo(3258080, 0); // 560K + 2,068.08K + 630K

      // Verificar promedios
      expect(reporte.promedioPorEmpleado.aportesEmpleado).toBe(280000); // 560K / 2
      expect(reporte.promedioPorEmpleado.aportesEmpleador).toBeCloseTo(1034040, 0); // 2,068.08K / 2
      expect(reporte.promedioPorEmpleado.parafiscales).toBe(315000); // 630K / 2
    });

    it('debe manejar reporte vacío', () => {
      const reporte = agente.generarReporteSeguridadSocial([]);

      expect(reporte.totalEmpleados).toBe(0);
      expect(reporte.totalAportesEmpleado).toBe(0);
      expect(reporte.totalAportesEmpleador).toBe(0);
      expect(reporte.totalParafiscales).toBe(0);
      expect(reporte.granTotal).toBe(0);
    });
  });

  describe('configuración', () => {
    it('debe permitir configuración sin fondo de solidaridad', async () => {
      const agenteSinFondo = new AgenteSeguridadSocial({
        incluirFondoSolidaridad: false
      });

      const resultado = await agenteSinFondo.calcularSeguridadSocial(empleado, 5000000, configuracionLegal);

      expect(resultado.seguridadSocial.pension.fondoSolidaridad).toBeUndefined();
    });

    it('debe permitir configuración personalizada', async () => {
      const agentePersonalizado = new AgenteSeguridadSocial({
        aplicarTopeSMLV: false,
        redondearValores: false,
        incluirFondoSolidaridad: false,
        incluirParafiscales: false
      });

      const resultado = await agentePersonalizado.calcularSeguridadSocial(empleado, 50000000, configuracionLegal);

      expect(resultado.parafiscales).toBeUndefined();
      expect(resultado.seguridadSocial.salud.baseCalculo).toBe(50000000);
      expect(resultado.seguridadSocial.pension.fondoSolidaridad).toBeUndefined();
    });
  });
});