import { AgenteSalarioBase } from '../AgenteSalarioBase';
import {
  Empleado,
  Cargo,
  ConfiguracionSalario,
  NivelExperiencia
} from '../../types/nomina.types';

describe('AgenteSalarioBase', () => {
  let agente: AgenteSalarioBase;

  beforeEach(() => {
    agente = new AgenteSalarioBase();
  });

  describe('calcularSalarioBase', () => {
    it('debe calcular correctamente salario base con todos los componentes', async () => {
      const empleado: Empleado = {
        id: '1',
        identificacion: '123456789',
        tipoIdentificacion: 'CC',
        nombres: 'Juan',
        apellidos: 'Pérez',
        fechaNacimiento: new Date('1990-01-01'),
        fechaIngreso: new Date('2022-01-01'),
        fechaContratacion: new Date('2022-01-01'),
        cargo: 'Desarrollador Senior',
        cargoId: '1',
        salarioBase: 3000000,
        tipoContrato: 'INDEFINIDO',
        centroCosto: 'TI',
        eps: 'EPS1',
        afp: 'AFP1',
        ccf: 'CCF1',
        nivelRiesgoARL: 2,
        nivelExperiencia: NivelExperiencia.MEDIO,
        zonaTrabajo: 'ZONA_1',
        activo: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      const cargo: Cargo = {
        id: '1',
        nombre: 'Desarrollador Senior',
        rangosSalariales: [
          {
            nivel: NivelExperiencia.MEDIO,
            salarioMinimo: 3000000,
            salarioMaximo: 3500000
          }
        ],
        activo: true
      };

      const configuracion: ConfiguracionSalario = {
        porcentajeAntiguedad: 2.5,
        valorAuxilioTransporte: 200000,
        topeAuxilioTransporte: 2380000
      };

      const resultado = await agente.calcularSalarioBase(empleado, cargo, configuracion);

      expect(resultado.empleadoId).toBe('1');
      expect(resultado.cargoId).toBe('1');
      expect(resultado.salarioFinal).toBeGreaterThan(0);
      expect(resultado.bonificacionAntiguedad).toBeGreaterThan(0);
      expect(resultado.ajusteZona).toBeGreaterThan(0);
      expect(resultado.auxilioTransporte).toBe(0); // Salario supera el tope
    });

    it('debe aplicar auxilio de transporte si salario está por debajo del tope', async () => {
      const empleado: Empleado = {
        id: '2',
        identificacion: '987654321',
        tipoIdentificacion: 'CC',
        nombres: 'María',
        apellidos: 'García',
        fechaNacimiento: new Date('1995-01-01'),
        fechaIngreso: new Date('2024-01-01'),
        fechaContratacion: new Date('2024-01-01'),
        cargo: 'Auxiliar Administrativo',
        cargoId: '2',
        salarioBase: 1800000,
        tipoContrato: 'INDEFINIDO',
        centroCosto: 'Administración',
        eps: 'EPS1',
        afp: 'AFP1',
        ccf: 'CCF1',
        nivelRiesgoARL: 1,
        nivelExperiencia: NivelExperiencia.JUNIOR,
        zonaTrabajo: 'ZONA_3',
        activo: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      const cargo: Cargo = {
        id: '2',
        nombre: 'Auxiliar Administrativo',
        rangosSalariales: [
          {
            nivel: NivelExperiencia.JUNIOR,
            salarioMinimo: 1800000,
            salarioMaximo: 2000000
          }
        ],
        activo: true
      };

      const configuracion: ConfiguracionSalario = {
        valorAuxilioTransporte: 200000,
        topeAuxilioTransporte: 2380000
      };

      const resultado = await agente.calcularSalarioBase(empleado, cargo, configuracion);

      expect(resultado.auxilioTransporte).toBe(200000);
    });

    it('debe ajustar salario al mínimo legal si es inferior', async () => {
      const empleado: Empleado = {
        id: '3',
        identificacion: '456123789',
        tipoIdentificacion: 'CC',
        nombres: 'Carlos',
        apellidos: 'López',
        fechaNacimiento: new Date('2000-01-01'),
        fechaIngreso: new Date('2024-01-01'),
        fechaContratacion: new Date('2024-01-01'),
        cargo: 'Pasante',
        cargoId: '3',
        salarioBase: 1000000,
        tipoContrato: 'APRENDIZAJE',
        centroCosto: 'TI',
        eps: 'EPS1',
        afp: 'AFP1',
        ccf: 'CCF1',
        nivelRiesgoARL: 1,
        nivelExperiencia: NivelExperiencia.JUNIOR,
        zonaTrabajo: 'ZONA_3',
        activo: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      const cargo: Cargo = {
        id: '3',
        nombre: 'Pasante',
        rangosSalariales: [
          {
            nivel: NivelExperiencia.JUNIOR,
            salarioMinimo: 1000000,
            salarioMaximo: 1200000
          }
        ],
        activo: true
      };

      const configuracion: ConfiguracionSalario = {};

      const resultado = await agente.calcularSalarioBase(empleado, cargo, configuracion);

      expect(resultado.salarioFinal).toBe(1461500); // SMLV 2025
    });

    it('debe lanzar error si el cargo no tiene rangos salariales', async () => {
      const empleado: Empleado = {
        id: '4',
        identificacion: '789456123',
        tipoIdentificacion: 'CC',
        nombres: 'Ana',
        apellidos: 'Martínez',
        fechaNacimiento: new Date('1992-01-01'),
        fechaIngreso: new Date('2024-01-01'),
        fechaContratacion: new Date('2024-01-01'),
        cargo: 'Cargo sin rangos',
        cargoId: '4',
        salarioBase: 2000000,
        tipoContrato: 'INDEFINIDO',
        centroCosto: 'Administración',
        eps: 'EPS1',
        afp: 'AFP1',
        ccf: 'CCF1',
        nivelRiesgoARL: 1,
        nivelExperiencia: NivelExperiencia.JUNIOR,
        zonaTrabajo: 'ZONA_3',
        activo: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      const cargo: Cargo = {
        id: '4',
        nombre: 'Cargo sin rangos',
        rangosSalariales: [],
        activo: true
      };

      const configuracion: ConfiguracionSalario = {};

      await expect(agente.calcularSalarioBase(empleado, cargo, configuracion))
        .rejects.toThrow('No hay rango salarial para nivel JUNIOR en cargo Cargo sin rangos');
    });

    it('debe lanzar error si no hay rango salarial para el nivel', async () => {
      const empleado: Empleado = {
        id: '5',
        identificacion: '321654987',
        tipoIdentificacion: 'CC',
        nombres: 'Luis',
        apellidos: 'Rodríguez',
        fechaNacimiento: new Date('1988-01-01'),
        fechaIngreso: new Date('2024-01-01'),
        fechaContratacion: new Date('2024-01-01'),
        cargo: 'Cargo con rango incompleto',
        cargoId: '5',
        salarioBase: 2000000,
        tipoContrato: 'INDEFINIDO',
        centroCosto: 'TI',
        eps: 'EPS1',
        afp: 'AFP1',
        ccf: 'CCF1',
        nivelRiesgoARL: 1,
        nivelExperiencia: NivelExperiencia.EXPERTO,
        zonaTrabajo: 'ZONA_3',
        activo: true,
        created_at: new Date(),
        updated_at: new Date()
      };

      const cargo: Cargo = {
        id: '5',
        nombre: 'Cargo con rango incompleto',
        rangosSalariales: [
          {
            nivel: NivelExperiencia.JUNIOR,
            salarioMinimo: 2000000
          }
        ],
        activo: true
      };

      const configuracion: ConfiguracionSalario = {};

      await expect(agente.calcularSalarioBase(empleado, cargo, configuracion))
        .rejects.toThrow('No hay rango salarial para nivel EXPERTO');
    });
  });

  describe('calcularBonificacionAntiguedad', () => {
    it('debe calcular bonificación de 0 para empleados nuevos', () => {
      const fechaReciente = new Date();
      fechaReciente.setMonth(fechaReciente.getMonth() - 6); // 6 meses de antigüedad

      const bonificacion = (agente as any).calcularBonificacionAntiguedad(
        3000000,
        fechaReciente,
        2.5
      );

      expect(bonificacion).toBe(0);
    });

    it('debe calcular bonificación para empleados con más de un año', () => {
      const fechaAntigua = new Date();
      fechaAntigua.setFullYear(fechaAntigua.getFullYear() - 3); // 3 años de antigüedad

      const bonificacion = (agente as any).calcularBonificacionAntiguedad(
        3000000,
        fechaAntigua,
        2.5
      );

      expect(bonificacion).toBe(225000); // 3 años * 2.5% * 3,000,000
    });
  });

  describe('aplicarAjusteZona', () => {
    it('debe aplicar ajuste de 10% para ZONA_1', () => {
      const salarioAjustado = (agente as any).aplicarAjusteZona(3000000, 'ZONA_1');
      expect(salarioAjustado).toBeCloseTo(3300000, 2);
    });

    it('debe aplicar ajuste de 5% para ZONA_2', () => {
      const salarioAjustado = (agente as any).aplicarAjusteZona(3000000, 'ZONA_2');
      expect(salarioAjustado).toBeCloseTo(3150000, 2);
    });

    it('debe mantener igual para ZONA_3', () => {
      const salarioAjustado = (agente as any).aplicarAjusteZona(3000000, 'ZONA_3');
      expect(salarioAjustado).toBe(3000000);
    });

    it('debe aplicar ajuste de -5% para ZONA_4', () => {
      const salarioAjustado = (agente as any).aplicarAjusteZona(3000000, 'ZONA_4');
      expect(salarioAjustado).toBeCloseTo(2850000, 2);
    });

    it('debe mantener igual para zona no especificada', () => {
      const salarioAjustado = (agente as any).aplicarAjusteZona(3000000, 'ZONA_DESCONOCIDA');
      expect(salarioAjustado).toBe(3000000);
    });
  });

  describe('ajusteMasivoSalarios', () => {
    it('debe procesar múltiples empleados correctamente', async () => {
      const empleados: Empleado[] = [
        {
          id: '1',
          identificacion: '111111111',
          tipoIdentificacion: 'CC',
          nombres: 'Empleado',
          apellidos: 'Uno',
          fechaNacimiento: new Date('1985-01-01'),
          fechaIngreso: new Date('2022-01-01'),
          fechaContratacion: new Date('2022-01-01'),
          cargo: 'Cargo Senior',
          cargoId: '1',
          salarioBase: 4000000,
          tipoContrato: 'INDEFINIDO',
          centroCosto: 'TI',
          eps: 'EPS1',
          afp: 'AFP1',
          ccf: 'CCF1',
          nivelRiesgoARL: 2,
          nivelExperiencia: NivelExperiencia.SENIOR,
          zonaTrabajo: 'ZONA_1',
          activo: true,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: '2',
          identificacion: '222222222',
          tipoIdentificacion: 'CC',
          nombres: 'Empleado',
          apellidos: 'Dos',
          fechaNacimiento: new Date('1998-01-01'),
          fechaIngreso: new Date('2024-01-01'),
          fechaContratacion: new Date('2024-01-01'),
          cargo: 'Cargo Junior',
          cargoId: '2',
          salarioBase: 2000000,
          tipoContrato: 'INDEFINIDO',
          centroCosto: 'Administración',
          eps: 'EPS1',
          afp: 'AFP1',
          ccf: 'CCF1',
          nivelRiesgoARL: 1,
          nivelExperiencia: NivelExperiencia.JUNIOR,
          zonaTrabajo: 'ZONA_3',
          activo: true,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      const cargos: Cargo[] = [
        {
          id: '1',
          nombre: 'Cargo Senior',
          rangosSalariales: [
            {
              nivel: NivelExperiencia.SENIOR,
              salarioMinimo: 4000000,
              salarioMaximo: 5000000
            }
          ],
          activo: true
        },
        {
          id: '2',
          nombre: 'Cargo Junior',
          rangosSalariales: [
            {
              nivel: NivelExperiencia.JUNIOR,
              salarioMinimo: 2000000,
              salarioMaximo: 2500000
            }
          ],
          activo: true
        }
      ];

      const configuracion: ConfiguracionSalario = {
        porcentajeAntiguedad: 2.5,
        valorAuxilioTransporte: 200000,
        topeAuxilioTransporte: 2380000
      };

      const resultados = await agente.ajusteMasivoSalarios(empleados, cargos, configuracion);

      expect(resultados).toHaveLength(2);
      expect(resultados[0].empleadoId).toBe('1');
      expect(resultados[1].empleadoId).toBe('2');
      expect(resultados.every(r => r.salarioFinal > 0)).toBe(true);
    });
  });
});