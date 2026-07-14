const { sequelize, User } = require('./src/models');

async function approveEmployeeKYC() {
  try {
    await sequelize.authenticate();
    console.log('📊 Conexión exitosa a la base de datos\n');

    // Obtener email del empleado del argumento
    const email = process.argv[2];
    
    if (!email) {
      console.log('❌ Debes proporcionar un email');
      console.log('Uso: node approve-employee-kyc.js <email>');
      console.log('\nUsuarios disponibles:');
      
      const users = await User.findAll({
        where: { role: 'empleado' },
        attributes: ['email', 'name', 'kycStatus'],
      });
      
      users.forEach((user, index) => {
        console.log(`  ${index + 1}. ${user.email} - ${user.name} [${user.kycStatus}]`);
      });
      
      process.exit(1);
    }

    // Buscar usuario
    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      console.log(`❌ Usuario con email ${email} no encontrado`);
      process.exit(1);
    }

    if (user.role !== 'empleado') {
      console.log(`❌ Usuario ${email} no es empleado (rol: ${user.role})`);
      process.exit(1);
    }

    // Aprobar KYC
    await user.update({ 
      kycStatus: 'approved',
      kycCompletedAt: new Date()
    });

    console.log('✅ KYC aprobado exitosamente');
    console.log(`   Email: ${user.email}`);
    console.log(`   Nombre: ${user.name}`);
    console.log(`   Estado: ${user.kycStatus}`);
    console.log(`   Fecha: ${user.kycCompletedAt}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

approveEmployeeKYC();
