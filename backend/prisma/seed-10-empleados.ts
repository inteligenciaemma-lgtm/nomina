import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Creando 10 empleados de prueba...');

  // Limpiar empleados existentes
  await prisma.empleado.deleteMany({});

  const empleados = [
    {
      identificacion: '123456789',
      tipoIdentificacion: 'CC',
      nombres: 'Juan Carlos',
      apellidos: 'Londoño Giraldo',
      fechaNacimiento: new Date('1985-03-15'),
      fechaIngreso: new Date('2020-01-10'),
      salarioBase: 3500000,
      tipoContrato: 'INDEFINIDO',
      cargo: 'Ingeniero de Sistemas',
      centroCosto: 'TI',
      eps: 'SURA',
      afp: 'Porvenir',
      ccf: 'Fenalco',
      nivelRiesgoARL: 2
    },
    {
      identificacion: '987654321',
      tipoIdentificacion: 'CC',
      nombres: 'María Fernanda',
      apellidos: 'Gómez Sánchez',
      fechaNacimiento: new Date('1990-07-22'),
      fechaIngreso: new Date('2019-05-15'),
      salarioBase: 2800000,
      tipoContrato: 'INDEFINIDO',
      cargo: 'Contadora Pública',
      centroCosto: 'Contabilidad',
      eps: 'Sanitas',
      afp: 'Colpensiones',
      ccf: 'Cafam',
      nivelRiesgoARL: 1
    },
    {
      identificacion: '456789123',
      tipoIdentificacion: 'CC',
      nombres: 'Carlos Andrés',
      apellidos: 'Rodríguez Torres',
      fechaNacimiento: new Date('1988-11-30'),
      fechaIngreso: new Date('2021-03-20'),
      salarioBase: 4200000,
      tipoContrato: 'INDEFINIDO',
      cargo: 'Gerente de Ventas',
      centroCosto: 'Ventas',
      eps: 'Coomeva',
      afp: 'Protección',
      ccf: 'Confecamaras',
      nivelRiesgoARL: 3
    },
    {
      identificacion: '789123456',
      tipoIdentificacion: 'CC',
      nombres: 'Ana María',
      apellidos: 'López Castro',
      fechaNacimiento: new Date('1992-05-18'),
      fechaIngreso: new Date('2022-08-01'),
      salarioBase: 2500000,
      tipoContrato: 'FIJO',
      cargo: 'Asistente Administrativa',
      centroCosto: 'Administración',
      eps: 'Nueva EPS',
      afp: 'Porvenir',
      ccf: 'Fenalco',
      nivelRiesgoARL: 1
    },
    {
      identificacion: '321654987',
      tipoIdentificacion: 'CC',
      nombres: 'Luis Eduardo',
      apellidos: 'Martínez Rincón',
      fechaNacimiento: new Date('1987-09-12'),
      fechaIngreso: new Date('2020-11-15'),
      salarioBase: 3200000,
      tipoContrato: 'INDEFINIDO',
      cargo: 'Desarrollador Full Stack',
      centroCosto: 'TI',
      eps: 'SURA',
      afp: 'Colpensiones',
      ccf: 'Cafam',
      nivelRiesgoARL: 2
    },
    {
      identificacion: '654987321',
      tipoIdentificacion: 'CC',
      nombres: 'Diana Carolina',
      apellidos: 'Herrera Gómez',
      fechaNacimiento: new Date('1993-12-05'),
      fechaIngreso: new Date('2023-02-01'),
      salarioBase: 3800000,
      tipoContrato: 'INDEFINIDO',
      cargo: 'Diseñadora UX/UI',
      centroCosto: 'TI',
      eps: 'Sanitas',
      afp: 'Protección',
      ccf: 'Confecamaras',
      nivelRiesgoARL: 1
    },
    {
      identificacion: '147258369',
      tipoIdentificacion: 'CC',
      nombres: 'Jorge Enrique',
      apellidos: 'Vargas Ruiz',
      fechaNacimiento: new Date('1984-06-25'),
      fechaIngreso: new Date('2018-07-10'),
      salarioBase: 4500000,
      tipoContrato: 'INDEFINIDO',
      cargo: 'Jefe de Producción',
      centroCosto: 'Producción',
      eps: 'Coomeva',
      afp: 'Porvenir',
      ccf: 'Fenalco',
      nivelRiesgoARL: 4
    },
    {
      identificacion: '963852741',
      tipoIdentificacion: 'CC',
      nombres: 'Laura Sofía',
      apellidos: 'Méndez Pérez',
      fechaNacimiento: new Date('1991-04-30'),
      fechaIngreso: new Date('2021-09-15'),
      salarioBase: 2900000,
      tipoContrato: 'FIJO',
      cargo: 'Recepcionista',
      centroCosto: 'Administración',
      eps: 'Nueva EPS',
      afp: 'Colpensiones',
      ccf: 'Cafam',
      nivelRiesgoARL: 1
    },
    {
      identificacion: '753951852',
      tipoIdentificacion: 'CC',
      nombres: 'Andrés Felipe',
      apellidos: 'Suárez Moreno',
      fechaNacimiento: new Date('1989-08-15'),
      fechaIngreso: new Date('2020-04-20'),
      salarioBase: 3600000,
      tipoContrato: 'INDEFINIDO',
      cargo: 'Analista de Marketing',
      centroCosto: 'Marketing',
      eps: 'SURA',
      afp: 'Protección',
      ccf: 'Confecamaras',
      nivelRiesgoARL: 2
    },
    {
      identificacion: '852741963',
      tipoIdentificacion: 'CC',
      nombres: 'Natalia Andrea',
      apellidos: 'Jiménez Castro',
      fechaNacimiento: new Date('1994-02-28'),
      fechaIngreso: new Date('2023-05-10'),
      salarioBase: 3100000,
      tipoContrato: 'FIJO',
      cargo: 'Coordinadora de RH',
      centroCosto: 'Recursos Humanos',
      eps: 'Sanitas',
      afp: 'Colpensiones',
      ccf: 'Cafam',
      nivelRiesgoARL: 1
    }
  ];

  for (const empleado of empleados) {
    await prisma.empleado.create({
      data: empleado
    });
  }

  console.log(`✅ ${empleados.length} empleados creados exitosamente`);
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });