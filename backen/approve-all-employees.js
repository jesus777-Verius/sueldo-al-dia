const { sequelize, User } = require('./src/models');

async function approveAllEmployees() {
  try {
    await sequelize.authenticate();
    console.log('Conexion exitosa a la base de datos\n');

    const [updated] = await User.update(
      { 
        kycStatus: 'approved',
        kycCompletedAt: new Date()
      },
      { where: { role: 'empleado' } }
    );

    console.log(`KYC aprobado para ${updated} empleados\n`);

    const users = await User.findAll({
      where: { role: 'empleado' },
      attributes: ['email', 'name', 'kycStatus'],
    });

    console.log('Estado actual:');
    users.forEach(u => {
      console.log(`  - ${u.email} (${u.name}) [${u.kycStatus}]`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

approveAllEmployees();
