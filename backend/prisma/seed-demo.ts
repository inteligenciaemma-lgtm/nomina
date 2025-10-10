import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Creando datos de prueba para el dashboard...');

  // Crear empleados de prueba
  const empleados = await Promise.all([
    prisma.empleado.create({
      data: {
        identificacion: '123456789',
        tipoIdentificacion: 'CC',
        nombres: 'Juan',
        apellidos: 'Pérez García',
        fechaNacimiento: new Date('1990-05-15'),
        fechaIngreso: new Date('2023-01-15'),
        salarioBase: 3000000,
        tipoContrato: 'INDEFINIDO',
        cargo: 'Desarrollador Senior',
        centroCosto: 'Tecnología',
        eps: 'SURA',
        afp: 'Porvenir',
        ccf: 'Fenalco',
        nivelRiesgoARL: 2,
        activo: true
      }
    }),
    prisma.empleado.create({
      data: {
        identificacion: '987654321',
        tipoIdentificacion: 'CC',
        nombres: 'María',
        apellidos: 'Rodríguez López',
        fechaNacimiento: new Date('1988-08-22'),
        fechaIngreso: new Date('2022-06-01'),
        salarioBase: 2500000,
        tipoContrato: 'INDEFINIDO',
        cargo: 'Diseñadora UX',
        centroCosto: 'Diseño',
        eps: 'Sanitas',
        afp: 'Colpensiones',
        ccf: 'Cafam',
        nivelRiesgoARL: 1,
        activo: true
      }
    }),
    prisma.empleado.create({
      data: {
        identificacion: '456789123',
        tipoIdentificacion: 'CC',
        nombres: 'Carlos',
        apellidos: 'Martínez Torres',
        fechaNacimiento: new Date('1985-12-10'),
        fechaIngreso: new Date('2021-03-20'),
        salarioBase: 4000000,
        tipoContrato: 'INDEFINIDO',
        cargo: 'Gerente de Proyectos',
        centroCosto: 'Operaciones',
        eps: 'Nueva EPS',
        afp: 'Protección',
        ccf: 'Confecamaras',
        nivelRiesgoARL: 3,
        activo: true
      }
    })
  ]);

  console.log(`✅ ${empleados.length} empleados creados`);

  // Crear períodos de nómina
  const hoy = new Date();
  const anioActual = hoy.getFullYear();
  const mesActual = hoy.getMonth();

  const periodos = await Promise.all([
    prisma.periodoNomina.create({
      data: {
        tipo: 'MENSUAL',
        anio: anioActual,
        mes: mesActual + 1,
        fechaInicio: new Date(anioActual, mesActual, 1),
        fechaFin: new Date(anioActual, mesActual + 1, 0),
        fechaPago: new Date(anioActual, mesActual + 1, 5),
        estado: 'CERRADO'
      }
    }),
    prisma.periodoNomina.create({
      data: {
        tipo: 'MENSUAL',
        anio: anioActual,
        mes: mesActual,
        fechaInicio: new Date(anioActual, mesActual - 1, 1),
        fechaFin: new Date(anioActual, mesActual, 0),
        fechaPago: new Date(anioActual, mesActual, 5),
        estado: 'CERRADO'
      }
    }),
    prisma.periodoNomina.create({
      data: {
        tipo: 'MENSUAL',
        anio: anioActual,
        mes: mesActual + 2,
        fechaInicio: new Date(anioActual, mesActual + 1, 1),
        fechaFin: new Date(anioActual, mesActual + 2, 0),
        fechaPago: new Date(anioActual, mesActual + 2, 5),
        estado: 'BORRADOR'
      }
    })
  ]);

  console.log(`✅ ${periodos.length} períodos creados`);

  // Crear liquidaciones de prueba
  for (const empleado of empleados) {
    for (const periodo of periodos.slice(0, 2)) { // Solo para períodos cerrados
      const salarioDevengado = empleado.salarioBase;
      const auxilioTransporte = empleado.salarioBase <= 2320000 ? 200000 : 0;
      const totalDevengado = salarioDevengado + auxilioTransporte;

      const salud = Math.round(salarioDevengado * 0.04);
      const pension = Math.round(salarioDevengado * 0.04);
      const totalDeducciones = salud + pension;

      const netoAPagar = totalDevengado - totalDeducciones;

      await prisma.liquidacionNomina.create({
        data: {
          empleadoId: empleado.id,
          periodoId: periodo.id,
          salarioBase: salarioDevengado,
          diasTrabajados: 30,
          auxilioTransporte: auxilioTransporte,
          totalDevengado: totalDevengado,
          saludEmpleado: salud,
          pensionEmpleado: pension,
          totalDeducciones: totalDeducciones,
          netoAPagar: netoAPagar,
          estado: 'PROCESADO'
        }
      });
    }
  }

  console.log(`✅ Liquidaciones creadas`);
  console.log('🎉 Datos de prueba creados exitosamente');
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });