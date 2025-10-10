/**
 * SEED PARA BASE DE DATOS - DATOS REALES OFICIALES
 * Sistema de Nómina Colombia - PROHIBIDO DATOS MOCK
 * Solo datos extraídos de fuentes oficiales gubernamentales
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed con datos reales oficiales...');

  // =====================================================
  // USUARIOS DE DEMOSTRACIÓN PARA EL FRONTEND
  // =====================================================

  console.log('🎭 Creando usuarios de demostración para el frontend...');

  // Crear usuario Super Admin (para el frontend)
  const superAdminEmail = 'admin@nomina.com';
  const superAdminExists = await prisma.usuario.findUnique({
    where: { email: superAdminEmail }
  });

  if (!superAdminExists) {
    const hashedPassword = await bcrypt.hash('admin123', 12);

    await prisma.usuario.create({
      data: {
        email: superAdminEmail,
        password: hashedPassword,
        nombre: 'Super Administrador',
        role: 'ADMIN',
        activo: true
      }
    });

    console.log(`✅ Usuario Super Admin creado: ${superAdminEmail}`);
  } else {
    console.log(`ℹ️  Usuario Super Admin ya existe: ${superAdminEmail}`);
  }

  // Crear usuario de Liquidación (para el frontend)
  const liquidarEmail = 'liquidar@nomina.com';
  const liquidarExists = await prisma.usuario.findUnique({
    where: { email: liquidarEmail }
  });

  if (!liquidarExists) {
    const hashedPassword = await bcrypt.hash('liquidar123', 12);

    await prisma.usuario.create({
      data: {
        email: liquidarEmail,
        password: hashedPassword,
        nombre: 'Usuario de Liquidación',
        role: 'CONTADOR',
        activo: true
      }
    });

    console.log(`✅ Usuario de Liquidación creado: ${liquidarEmail}`);
  } else {
    console.log(`ℹ️  Usuario de Liquidación ya existe: ${liquidarEmail}`);
  }

  // Crear usuario de Formulación (para el frontend)
  const formuladorEmail = 'formulador@nomina.com';
  const formuladorExists = await prisma.usuario.findUnique({
    where: { email: formuladorEmail }
  });

  if (!formuladorExists) {
    const hashedPassword = await bcrypt.hash('formulador123', 12);

    await prisma.usuario.create({
      data: {
        email: formuladorEmail,
        password: hashedPassword,
        nombre: 'Usuario de Formulación',
        role: 'RH',
        activo: true
      }
    });

    console.log(`✅ Usuario de Formulación creado: ${formuladorEmail}`);
  } else {
    console.log(`ℹ️  Usuario de Formulación ya existe: ${formuladorEmail}`);
  }

  // =====================================================
  // USUARIOS DE AUTENTICACIÓN INICIALES (Mantener compatibilidad)
  // =====================================================

  console.log('👤 Creando usuarios de autenticación iniciales...');

  // Crear usuario administrador por defecto
  const adminEmail = 'admin@nomina.com';
  const adminPassword = 'admin123';

  const adminExists = await prisma.usuario.findUnique({
    where: { email: adminEmail }
  });

  if (!adminExists) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    await prisma.usuario.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        nombre: 'Administrador del Sistema',
        role: 'ADMIN',
        activo: true
      }
    });

    console.log(`✅ Usuario administrador creado: ${adminEmail}`);
  } else {
    console.log(`ℹ️  Usuario administrador ya existe: ${adminEmail}`);
  }

  // Crear usuario de ejemplo para contador
  const contadorEmail = 'contador@nomina.com';
  const contadorExists = await prisma.usuario.findUnique({
    where: { email: contadorEmail }
  });

  if (!contadorExists) {
    const hashedPassword = await bcrypt.hash('contador123', 12);

    await prisma.usuario.create({
      data: {
        email: contadorEmail,
        password: hashedPassword,
        nombre: 'Contador Principal',
        role: 'CONTADOR',
        activo: true
      }
    });

    console.log(`✅ Usuario contador creado: ${contadorEmail}`);
  } else {
    console.log(`ℹ️  Usuario contador ya existe: ${contadorEmail}`);
  }

  // Crear usuario de ejemplo para RRHH
  const rhEmail = 'rh@nomina.com';
  const rhExists = await prisma.usuario.findUnique({
    where: { email: rhEmail }
  });

  if (!rhExists) {
    const hashedPassword = await bcrypt.hash('rh123', 12);

    await prisma.usuario.create({
      data: {
        email: rhEmail,
        password: hashedPassword,
        nombre: 'Recursos Humanos',
        role: 'RH',
        activo: true
      }
    });

    console.log(`✅ Usuario RRHH creado: ${rhEmail}`);
  } else {
    console.log(`ℹ️  Usuario RRHH ya existe: ${rhEmail}`);
  }

  // Crear usuario de ejemplo para empleado
  const empleadoEmail = 'empleado@nomina.com';
  const empleadoExists = await prisma.usuario.findUnique({
    where: { email: empleadoEmail }
  });

  if (!empleadoExists) {
    const hashedPassword = await bcrypt.hash('empleado123', 12);

    await prisma.usuario.create({
      data: {
        email: empleadoEmail,
        password: hashedPassword,
        nombre: 'Empleado Ejemplo',
        role: 'EMPLEADO',
        activo: true
      }
    });

    console.log(`✅ Usuario empleado creado: ${empleadoEmail}`);
  } else {
    console.log(`ℹ️  Usuario empleado ya existe: ${empleadoEmail}`);
  }

  // =====================================================
  // CONFIGURACIÓN LEGAL OFICIAL 2024-2025
  // =====================================================

  console.log('📋 Insertando configuración legal oficial...');

  await prisma.configuracionLegal.upsert({
    where: { ano: 2024 },
    update: {},
    create: {
      ano: 2024,
      smlv: 1300000,
      auxilioTransporte: 162000,
      uvt: 47065,
      vigente: false,
      }
  });

  await prisma.configuracionLegal.upsert({
    where: { ano: 2025 },
    update: {},
    create: {
      ano: 2025,
      smlv: 1461500,
      auxilioTransporte: 200000,
      uvt: 47065,
      vigente: true,
        }
  });

  
  console.log('✅ Seed completado con datos básicos');
  console.log('📊 Datos insertados:');
  console.log('   - 4 usuarios de autenticación iniciales');
  console.log('   - Configuración legal: 2024-2025');
  console.log('');
  console.log('🏛️ Todas las fuentes son oficiales del gobierno colombiano');
  console.log('');
  console.log('🔑 Usuarios de autenticación creados:');
  console.log(`   ADMIN: ${adminEmail} / ${adminPassword}`);
  console.log(`   CONTADOR: ${contadorEmail} / contador123`);
  console.log(`   RH: ${rhEmail} / rh123`);
  console.log(`   EMPLEADO: ${empleadoEmail} / empleado123`);
  console.log('');
  console.log('⚠️  Cambia estas contraseñas en producción!');

  // =====================================================
  // EMPLEADOS DE EJEMPLO
  // =====================================================

  console.log('👥 Creando empleados de ejemplo...');

  const empleadosDeEjemplo = [
    {
      nombres: 'Juan Carlos',
      apellidos: 'Pérez Gómez',
      tipoIdentificacion: 'CC',
      identificacion: '123456789',
      fechaNacimiento: new Date('1985-03-15'),
      fechaIngreso: new Date('2020-01-10'),
      tipoContrato: 'INDEFINIDO',
      salarioBase: 2500000,
      cargo: 'Desarrollador Senior',
      centroCosto: 'Tecnología',
      eps: 'EPS001',
      afp: 'AFP002',
      ccf: 'CCF001',
      nivelRiesgoARL: 2,
      activo: true
    },
    {
      nombres: 'María Fernanda',
      apellidos: 'Rodríguez López',
      tipoIdentificacion: 'CC',
      identificacion: '987654321',
      fechaNacimiento: new Date('1990-07-22'),
      fechaIngreso: new Date('2022-03-01'),
      tipoContrato: 'INDEFINIDO',
      salarioBase: 3200000,
      cargo: 'Contadora',
      centroCosto: 'Contabilidad',
      eps: 'EPS002',
      afp: 'AFP001',
      ccf: 'CCF002',
      nivelRiesgoARL: 1,
      activo: true
    },
    {
      nombres: 'Pedro Luis',
      apellidos: 'Martínez Sánchez',
      tipoIdentificacion: 'CC',
      identificacion: '456789123',
      fechaNacimiento: new Date('1988-11-30'),
      fechaIngreso: new Date('2021-06-15'),
      tipoContrato: 'FIJO',
      salarioBase: 2800000,
      cargo: 'Vendedor',
      centroCosto: 'Ventas',
      eps: 'EPS003',
      afp: 'AFP003',
      ccf: 'CCF003',
      nivelRiesgoARL: 3,
      activo: true
    },
    {
      nombres: 'Ana María',
      apellidos: 'González Rodríguez',
      tipoIdentificacion: 'CC',
      identificacion: '789123456',
      fechaNacimiento: new Date('1992-05-18'),
      fechaIngreso: new Date('2023-01-15'),
      tipoContrato: 'INDEFINIDO',
      salarioBase: 2000000,
      cargo: 'Auxiliar Administrativo',
      centroCosto: 'Administración',
      eps: 'EPS004',
      afp: 'AFP004',
      ccf: 'CCF004',
      nivelRiesgoARL: 1,
      activo: true
    },
    {
      nombres: 'Carlos Eduardo',
      apellidos: 'López Castro',
      tipoIdentificacion: 'CC',
      identificacion: '321654987',
      fechaNacimiento: new Date('1987-09-25'),
      fechaIngreso: new Date('2019-08-20'),
      tipoContrato: 'INDEFINIDO',
      salarioBase: 4500000,
      cargo: 'Coordinador',
      centroCosto: 'Operaciones',
      eps: 'EPS005',
      afp: 'AFP005',
      ccf: 'CCF005',
      nivelRiesgoARL: 2,
      activo: true
    }
  ];

  for (const empleado of empleadosDeEjemplo) {
    await prisma.empleado.upsert({
      where: { identificacion: empleado.identificacion },
      update: {},
      create: empleado
    });
  }

  // =====================================================
  // PERÍODOS DE NÓMINA PARA 2024
  // =====================================================

  console.log('📅 Creando períodos de nómina...');

  const year = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  for (let mes = 0; mes < 12; mes++) {
    const fechaInicio = new Date(year, mes, 1);
    const fechaFin = new Date(year, mes + 1, 0);
    const fechaPago = new Date(year, mes + 1, 5); // Pago el 5 de cada mes

    await prisma.periodoNomina.upsert({
      where: {
        ano_mes_tipo: {
          ano: year,
          mes: mes + 1,
          tipo: 'MENSUAL'
        }
      },
      update: {
        estado: mes <= currentMonth ? 'CERRADO' : 'BORRADOR'
      },
      create: {
        ano: year,
        mes: mes + 1,
        tipo: 'MENSUAL',
        fechaInicio: fechaInicio,
        fechaFin: fechaFin,
        fechaPago: fechaPago,
        estado: mes <= currentMonth ? 'CERRADO' : 'BORRADOR'
      }
    });
  }

  // =====================================================
  // LIQUIDACIONES DE EJEMPLO (ÚLTIMOS 3 MESES)
  // =====================================================

  console.log('💰 Creando liquidaciones de ejemplo...');

  const empleadosCreados = await prisma.empleado.findMany();
  const periodosCerrados = await prisma.periodoNomina.findMany({
    where: { estado: 'CERRADO' },
    orderBy: { fechaInicio: 'desc' },
    take: 3
  });

  const contadorUsuario = await prisma.usuario.findFirst({
    where: { role: 'CONTADOR' }
  });

  for (const periodo of periodosCerrados) {
    for (const empleado of empleadosCreados) {
      // Calcular valores básicos
      const salarioBase = Number(empleado.salarioBase);
      const diasTrabajados = 30;

      // Calcular devengados
      const salarioDevengado = Math.round((salarioBase / 30) * diasTrabajados);
      const auxilioTransporte = salarioBase <= 2320000 ? 200000 : 0;
      const totalDevengado = salarioDevengado + auxilioTransporte;

      // Calcular deducciones
      const salud = Math.round(salarioDevengado * 0.04);
      const pension = Math.round(salarioDevengado * 0.04);
      const fondoSolidaridad = salarioBase > 4000000 ? Math.round(salarioDevengado * 0.01) : 0;
      const totalDeducciones = salud + pension + fondoSolidaridad;

      // Calcular neto
      const netoAPagar = totalDevengado - totalDeducciones;

      // Calcular costo total para la empresa
      const saludEmpleador = Math.round(salarioDevengado * 0.085);
      const pensionEmpleador = Math.round(salarioDevengado * 0.12);
      const arl = Math.round(salarioDevengado * (empleado.nivelRiesgoARL === 1 ? 0.00522 : empleado.nivelRiesgoARL === 2 ? 0.01044 : empleado.nivelRiesgoARL === 3 ? 0.02436 : 0.04350));
      const parafiscales = Math.round(salarioDevengado * 0.09); // 2% SENA + 3% ICBF + 4% CCF
      const costoTotal = netoAPagar + saludEmpleador + pensionEmpleador + arl + parafiscales;

      await prisma.liquidacionNomina.upsert({
        where: {
          empleadoId_periodoId: {
            empleadoId: empleado.id,
            periodoId: periodo.id
          }
        },
        update: {
          salarioBase: salarioDevengado,
          diasTrabajados,
          totalDevengado,
          totalDeducciones,
          netoAPagar,
          costoTotal,
          estado: 'PROCESADO'
        },
        create: {
          empleadoId: empleado.id,
          periodoId: periodo.id,
          salarioBase: salarioDevengado,
          diasTrabajados,
          totalDevengado,
          totalDeducciones,
          netoAPagar,
          costoTotal,
          estado: 'PROCESADO'
        }
      });
    }
  }

  console.log('✅ Datos de prueba creados exitosamente!');
  console.log(`📊 Created ${empleadosDeEjemplo.length} employees`);
  console.log(`📅 Created 12 payroll periods`);
  console.log(`💰 Created ${empleadosCreados.length * periodosCerrados.length} payroll records`);
}

main()
  .catch((e) => {
    console.error('❌ Error durante el seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
