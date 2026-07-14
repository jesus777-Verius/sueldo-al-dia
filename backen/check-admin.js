const { sequelize, User } = require('./src/models');
const bcrypt = require('bcryptjs');

async function checkAdmin() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos\n');

    // Buscar todos los super_admin
    const admins = await User.findAll({
      where: { role: 'super_admin' },
      attributes: ['id', 'name', 'email', 'role', 'password']
    });

    console.log('📊 SUPER ADMINS EN LA BASE DE DATOS:\n');
    console.log('═══════════════════════════════════════');

    if (admins.length === 0) {
      console.log('❌ No hay usuarios super_admin');
      console.log('\n🔧 Creando super admin...\n');

      // Crear super admin
      const admin = await User.create({
        name: 'Super Admin',
        email: 'admin@sueldoaldia.com',
        password: 'password123', // Será hasheado por el hook
        role: 'super_admin',
        kycStatus: 'approved'
      });

      console.log('✅ Super Admin creado exitosamente');
      console.log(`   Email: ${admin.email}`);
      console.log(`   Password: password123`);
    } else {
      admins.forEach((admin, index) => {
        console.log(`${index + 1}. ${admin.name}`);
        console.log(`   Email: ${admin.email}`);
        console.log(`   Role: ${admin.role}`);
        console.log(`   Password hash: ${admin.password.substring(0, 20)}...`);
        console.log('');
      });

      console.log('═══════════════════════════════════════');
      console.log('\n🔐 CREDENCIALES PARA LOGIN:\n');
      admins.forEach(admin => {
        console.log(`Email: ${admin.email}`);
        console.log(`Password: password123`);
        console.log('');
      });
    }

    // Verificar si la contraseña funciona
    if (admins.length > 0) {
      const admin = admins[0];
      const isValid = await bcrypt.compare('password123', admin.password);
      
      console.log('🧪 PRUEBA DE CONTRASEÑA:');
      console.log(`   Email: ${admin.email}`);
      console.log(`   Password: password123`);
      console.log(`   ¿Es válida?: ${isValid ? '✅ SÍ' : '❌ NO'}`);
      
      if (!isValid) {
        console.log('\n🔧 Actualizando contraseña...');
        const newHash = await bcrypt.hash('password123', 10);
        await admin.update({ password: newHash });
        console.log('✅ Contraseña actualizada correctamente');
      }
    }

    console.log('\n═══════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkAdmin();
