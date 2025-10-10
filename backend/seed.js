const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Crear usuario admin
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@nomina.com' },
    update: {},
    create: {
      email: 'admin@nomina.com',
      password: hashedPassword,
      nombre: 'Super Administrador',
      role: 'ADMIN',
      activo: true,
    },
  });

  console.log('Admin user created:', admin.email);

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });