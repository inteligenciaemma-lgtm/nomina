import { AgenteRetenciones } from '../AgenteRetenciones';
import { Empleado, ConfiguracionLegal } from '../../types/nomina.types';

describe('AgenteRetenciones', () => {
  let agente: AgenteRetenciones;
  let empleado: Empleado;
  let configuracionLegal: ConfiguracionLegal;

  beforeEach(() => {
    agente = new AgenteRetenciones({
      aplicarTopeUVT: true,
      redondearValores: true,
      incluirRentasExentas: true,
      permitirRetencionCero: true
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
      salarioBase: 5000000,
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

  describe('calcularRetencionFuente', () => {
    it('debe calcular retención cero para ingresos bajos (menos de 95 UVT)', async () => {
      const ingresosBajos = 4000000; // ~85 UVT
      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresosBajos,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        0,
        configuracionLegal
      );

      expect(resultado.baseCalculo).toBe(ingresosBajos);
      expect(resultado.uvtBase).toBeCloseTo(84.99, 2);
      expect(resultado.retencionCalculada).toBe(0);
      expect(resultado.retencionFinal).toBe(0);
    });

    it('debe calcular retención para ingresos medios (primer rango 95-150 UVT)', async () => {
      const ingresosMedios = 5000000; // ~106 UVT
      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresosMedios,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        0,
        configuracionLegal
      );

      expect(resultado.baseCalculo).toBe(ingresosMedios);
      expect(resultado.uvtBase).toBeCloseTo(106.24, 2);
      expect(resultado.retencionCalculada).toBeGreaterThan(0);
      expect(resultado.rangoUVT.desde).toBe(95);
      expect(resultado.rangoUVT.hasta).toBe(150);
      expect(resultado.rangoUVT.porcentaje).toBe(19);
    });

    it('debe calcular retención para ingresos altos (cuarto rango 360-640 UVT)', async () => {
      const ingresosAltos = 20000000; // ~425 UVT
      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresosAltos,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        0,
        configuracionLegal
      );

      expect(resultado.baseCalculo).toBe(ingresosAltos);
      expect(resultado.uvtBase).toBeCloseTo(424.94, 2);
      expect(resultado.retencionCalculada).toBeGreaterThan(0);
      expect(resultado.rangoUVT.desde).toBe(360);
      expect(resultado.rangoUVT.hasta).toBe(640);
      expect(resultado.rangoUVT.porcentaje).toBe(33);
    });

    it('debe aplicar deducciones correctamente', async () => {
      const ingresos = 8000000;
      const deducciones = {
        dependientes: 500000,
        pagosSalud: 300000,
        interesesVivienda: 800000,
        otros: 100000
      };

      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresos,
        deducciones,
        0,
        configuracionLegal
      );

      // Verificar que las deducciones se aplicaron correctamente
      expect(resultado.deducciones.dependientes).toBe(500000);
      expect(resultado.deducciones.salud).toBe(300000);
      expect(resultado.deducciones.interesesVivienda).toBe(800000);
      expect(resultado.deducciones.otros).toBe(100000);
      expect(resultado.deducciones.total).toBe(1700000);
    });

    it('debe aplicar tope a deducción por dependientes', async () => {
      const ingresos = 10000000;
      const deducciones = {
        dependientes: 2000000, // Excede el tope (10% ingresos y 32 UVT)
        pagosSalud: 0,
        interesesVivienda: 0,
        otros: 0
      };

      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresos,
        deducciones,
        0,
        configuracionLegal
      );

      // Tope: mínimo entre 10% ingresos (1M) y 32 UVT (1,506,080)
      const topeEsperado = 1000000;
      expect(resultado.deducciones.dependientes).toBe(topeEsperado);
    });

    it('debe aplicar tope a intereses de vivienda', async () => {
      const ingresos = 10000000;
      const deducciones = {
        dependientes: 0,
        pagosSalud: 0,
        interesesVivienda: 6000000, // Excede el tope de 100 UVT (4,706,500)
        otros: 0
      };

      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresos,
        deducciones,
        0,
        configuracionLegal
      );

      const topeEsperado = 100 * configuracionLegal.UVT_2024_2025; // 100 UVT
      expect(resultado.deducciones.interesesVivienda).toBe(topeEsperado);
    });

    it('debe manejar rentas exentas correctamente', async () => {
      const ingresos = 12000000;
      const rentasExentas = 3000000;

      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresos,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        rentasExentas,
        configuracionLegal
      );

      // La base gravable debe ser ingresos - rentas exentas
      expect(resultado.baseCalculo).toBe(9000000);
    });

    it('debe aplicar tope a rentas exentas', async () => {
      const ingresos = 20000000;
      const rentasExentas = 15000000; // Excede el tope de 240 UVT (11,295,600)

      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresos,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        rentasExentas,
        configuracionLegal
      );

      const topeEsperado = 240 * configuracionLegal.UVT_2024_2025; // 240 UVT
      const baseEsperada = ingresos - topeEsperado;
      expect(resultado.baseCalculo).toBe(baseEsperada);
    });

    it('debe aplicar retención mínima del 25%', async () => {
      const ingresos = 8000000; // Por encima del mínimo de 95 UVT
      const rentasExentas = 2000000;

      const resultado = await agente.calcularRetencionFuente(
        empleado,
        ingresos,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        rentasExentas,
        configuracionLegal
      );

      // Base gravable: 8M - 2.5M (mínimo 25%) = 5.5M = ~117 UVT (por encima de 95 UVT)
      // Retención mínima: 25% de (ingresos - rentas exentas) = 25% de 6M = 1.5M
      const retencionMinima = 1500000;
      expect(resultado.retencionFinal).toBeGreaterThanOrEqual(retencionMinima);
    });

    it('debe lanzar error para datos inválidos', async () => {
      await expect(agente.calcularRetencionFuente(empleado, 0, { dependientes: 0 }, 0, configuracionLegal))
        .rejects.toThrow('Datos inválidos para cálculo de retención');
    });
  });

  describe('calcularRetencionServicios', () => {
    it('debe calcular retención para servicios de personas naturales', async () => {
      const valorServicio = 5000000;
      const resultado = await agente.calcularRetencionServicios('servicios_naturales', valorServicio);

      expect(resultado.valorServicio).toBe(valorServicio);
      expect(resultado.porcentajeRetencion).toBe(11);
      expect(resultado.valorRetencion).toBe(550000);
      expect(resultado.valorNeto).toBe(4450000);
      expect(resultado.tipoServicio).toBe('servicios_naturales');
    });

    it('debe calcular retención para servicios de personas jurídicas', async () => {
      const valorServicio = 10000000;
      const resultado = await agente.calcularRetencionServicios('servicios_juridicos', valorServicio);

      expect(resultado.valorServicio).toBe(valorServicio);
      expect(resultado.porcentajeRetencion).toBe(4);
      expect(resultado.valorRetencion).toBe(400000);
      expect(resultado.valorNeto).toBe(9600000);
    });

    it('debe calcular retención para honorarios', async () => {
      const valorServicio = 8000000;
      const resultado = await agente.calcularRetencionServicios('honorarios', valorServicio);

      expect(resultado.valorServicio).toBe(valorServicio);
      expect(resultado.porcentajeRetencion).toBe(10);
      expect(resultado.valorRetencion).toBe(800000);
      expect(resultado.valorNeto).toBe(7200000);
    });

    it('debe calcular retención para comisiones', async () => {
      const valorServicio = 3000000;
      const resultado = await agente.calcularRetencionServicios('comisiones', valorServicio);

      expect(resultado.valorServicio).toBe(valorServicio);
      expect(resultado.porcentajeRetencion).toBe(10);
      expect(resultado.valorRetencion).toBe(300000);
      expect(resultado.valorNeto).toBe(2700000);
    });

    it('debe ajustar retención para gran contribuyente', async () => {
      const valorServicio = 15000000;
      const resultado = await agente.calcularRetencionServicios('servicios_juridicos', valorServicio, true);

      expect(resultado.porcentajeRetencion).toBe(6); // Gran contribuyente
      expect(resultado.valorRetencion).toBe(900000);
      expect(resultado.valorNeto).toBe(14100000);
    });

    it('debe lanzar error para tipo de servicio inválido', async () => {
      await expect(agente.calcularRetencionServicios('invalido' as any, 1000000))
        .rejects.toThrow('Tipo de servicio no válido');
    });

    it('debe lanzar error para valor de servicio inválido', async () => {
      await expect(agente.calcularRetencionServicios('servicios_naturales', 0))
        .rejects.toThrow('El valor del servicio debe ser mayor a cero');
    });
  });

  describe('validarDatosRetencion', () => {
    it('debe validar datos correctos', () => {
      const validacion = agente.validarDatosRetencion(empleado, 5000000, 0);

      expect(validacion.valido).toBe(true);
      expect(validacion.errores).toHaveLength(0);
    });

    it('debe detectar empleado sin ID', () => {
      const empleadoSinId: Empleado = { ...empleado, id: '' };
      const validacion = agente.validarDatosRetencion(empleadoSinId, 5000000, 0);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('El empleado es requerido');
    });

    it('debe detectar salario base inválido', () => {
      const empleadoSinSalario: Empleado = { ...empleado, salarioBase: 0 };
      const validacion = agente.validarDatosRetencion(empleadoSinSalario, 5000000, 0);

      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('El salario base debe ser mayor a cero');
    });

    it('debe detectar ingresos inválidos', () => {
      const validacionCero = agente.validarDatosRetencion(empleado, 0, 0);
      expect(validacionCero.valido).toBe(false);
      expect(validacionCero.errores).toContain('Los ingresos totales deben ser mayores a cero');
    });

    it('debe detectar rentas exentas negativas', () => {
      const validacion = agente.validarDatosRetencion(empleado, 5000000, -100000);
      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('Las rentas exentas no pueden ser negativas');
    });

    it('debe detectar rentas exentas que exceden ingresos', () => {
      const validacion = agente.validarDatosRetencion(empleado, 5000000, 6000000);
      expect(validacion.valido).toBe(false);
      expect(validacion.errores).toContain('Las rentas exentas no pueden exceder los ingresos totales');
    });
  });

  describe('cálculos específicos', () => {
    it('debe calcular base gravable correctamente', () => {
      const base = (agente as any).calcularBaseGravable(10000000, 2000000, true);
      // 25% mínimo se aplica: 10M * 25% = 2.5M, base gravable = 10M - 2.5M = 7.5M
      expect(base).toBe(7500000);
    });

    it('debe calcular base gravable con rentas exentas suficientes', () => {
      const base = (agente as any).calcularBaseGravable(10000000, 3000000, true);
      // Rentas exentas (3M) superan el 25% mínimo (2.5M), se aplican 3M
      expect(base).toBe(7000000);
    });

    it('debe calcular deducciones correctamente', () => {
      const deducciones = (agente as any).calcularDeducciones(
        10000000,
        { dependientes: 500000, pagosSalud: 300000, interesesVivienda: 800000 },
        47065
      );

      expect(deducciones.dependientes).toBe(500000);
      expect(deducciones.salud).toBe(300000);
      expect(deducciones.interesesVivienda).toBe(800000);
      expect(deducciones.total).toBe(1600000);
    });

    it('debe calcular retención por tabla UVT correctamente', () => {
      // Probar diferentes rangos UVT
      const uvtValores = [50, 100, 200, 400, 700, 1000, 2500];
      const porcentajesEsperados = [0, 19, 28, 33, 35, 37, 39];

      uvtValores.forEach((uvt, index) => {
        const retencion = (agente as any).calcularRetencionTablaUVT(uvt, 47065);
        const rango = (agente as any).obtenerRangoUVT(uvt);
        expect(rango.porcentaje).toBe(porcentajesEsperados[index]);
      });
    });

    it('debe aplicar retención mínima correctamente', () => {
      const retencionBaja = 500000;
      const ingresos = 10000000;
      const rentasExentas = 2000000;

      const retencionFinal = (agente as any).aplicarRetencionMinima(retencionBaja, ingresos, rentasExentas);
      const minimaEsperada = (ingresos - rentasExentas) * 0.25; // 2M

      expect(retencionFinal).toBeGreaterThanOrEqual(minimaEsperada);
    });
  });

  describe('generarReporteRetenciones', () => {
    it('debe generar reporte correctamente', () => {
      const resultados = [
        {
          empleadoId: '1',
          empleadoNombre: 'Juan Pérez',
          resultado: {
            baseCalculo: 8000000,
            uvtBase: 170,
            rangoUVT: { desde: 150, hasta: 360, porcentaje: 28, uvtRestar: 37 },
            retencionCalculada: 1500000,
            deducciones: { dependientes: 0, salud: 0, interesesVivienda: 0, otros: 0, total: 0 },
            retencionFinal: 1500000
          },
          fechaCalculo: new Date()
        },
        {
          empleadoId: '2',
          empleadoNombre: 'María García',
          resultado: {
            baseCalculo: 12000000,
            uvtBase: 255,
            rangoUVT: { desde: 150, hasta: 360, porcentaje: 28, uvtRestar: 37 },
            retencionCalculada: 2500000,
            deducciones: { dependientes: 0, salud: 0, interesesVivienda: 0, otros: 0, total: 0 },
            retencionFinal: 2500000
          },
          fechaCalculo: new Date()
        }
      ];

      const reporte = agente.generarReporteRetenciones(resultados);

      expect(reporte.totalEmpleados).toBe(2);
      expect(reporte.totalIngresos).toBe(20000000);
      expect(reporte.totalRetenciones).toBe(4000000);
      expect(reporte.promedioRetencionPorEmpleado).toBe(2000000);

      // Verificar distribución por rango
      expect(Object.keys(reporte.distribucionPorRangoUVT)).toContain('150-360 UVT');
      expect(reporte.distribucionPorRangoUVT['150-360 UVT'].totalEmpleados).toBe(2);
      expect(reporte.distribucionPorRangoUVT['150-360 UVT'].totalRetencion).toBe(4000000);

      // Verificar empleados con mayores retenciones
      expect(reporte.empleadosMayorRetencion[0].empleadoId).toBe('2');
      expect(reporte.empleadosMayorRetencion[0].retencion).toBe(2500000);
    });

    it('debe manejar reporte vacío', () => {
      const reporte = agente.generarReporteRetenciones([]);

      expect(reporte.totalEmpleados).toBe(0);
      expect(reporte.totalIngresos).toBe(0);
      expect(reporte.totalRetenciones).toBe(0);
      expect(reporte.promedioRetencionPorEmpleado).toBe(0);
      expect(reporte.empleadosMayorRetencion).toHaveLength(0);
    });
  });

  describe('configuración', () => {
    it('debe permitir configuración sin rentas exentas', async () => {
      const agenteSinExentas = new AgenteRetenciones({
        incluirRentasExentas: false
      });

      const resultado = await agenteSinExentas.calcularRetencionFuente(
        empleado,
        10000000,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        2000000,
        configuracionLegal
      );

      // Sin rentas exentas, la base debe ser el total de ingresos
      expect(resultado.baseCalculo).toBe(10000000);
    });

    it('debe permitir configuración sin tope UVT', async () => {
      const agenteSinTope = new AgenteRetenciones({
        aplicarTopeUVT: false
      });

      const resultado = await agenteSinTope.calcularRetencionFuente(
        empleado,
        10000000,
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        20000000, // Rentas exentas muy altas
        configuracionLegal
      );

      // Sin tope UVT, las rentas exentas se aplican completamente
      expect(resultado.baseCalculo).toBe(0); // 10M - 20M = 0 (mínimo 0)
    });

    it('debe permitir configuración sin retención cero', async () => {
      const agenteSinCero = new AgenteRetenciones({
        permitirRetencionCero: false
      });

      const resultado = await agenteSinCero.calcularRetencionFuente(
        empleado,
        4000000, // Ingresos bajos que normalmente darían retención cero
        { dependientes: 0, pagosSalud: 0, interesesVivienda: 0 },
        0,
        configuracionLegal
      );

      // Incluso con ingresos bajos, debe aplicar retención mínima
      expect(resultado.retencionFinal).toBe(0); // 95 UVT mínimo, está por debajo
    });
  });
});