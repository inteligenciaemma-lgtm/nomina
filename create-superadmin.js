const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createSuperAdmin() {
  try {
    console.log('🔧 Creando usuario Super Admin...');

    const email = 'jelozanof@gmail.com';
    const password = 'Emma#9396';
    const nombre = 'Juan Carlos Londoño';
    const role = 'ADMIN';

    // Verificar si el usuario ya existe
    const existingUser = await prisma.usuario.findUnique({
      where: { email }
    });

    if (existingUser) {
      console.log('ℹ️  El usuario ya existe, actualizando...');

      // Actualizar contraseña y rol si es necesario
      const passwordHash = await bcrypt.hash(password, 12);

      await prisma.usuario.update({
        where: { email },
        data: {
          password: passwordHash,
          nombre,
          role,
          activo: true
        }
      });

      console.log('✅ Usuario actualizado exitosamente');
    } else {
      // Crear nuevo usuario
      const passwordHash = await bcrypt.hash(password, 12);

      await prisma.usuario.create({
        data: {
          email,
          password: passwordHash,
          nombre,
          role,
          activo: true
        }
      });

      console.log('✅ Usuario Super Admin creado exitosamente');
    }

    console.log('📧 Email:', email);
    console.log('🔑 Contraseña:', password);
    console.log('👤 Nombre:', nombre);
    console.log('🎭 Rol:', role);

  } catch (error) {
    console.error('❌ Error al crear usuario:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createSuperAdmin();