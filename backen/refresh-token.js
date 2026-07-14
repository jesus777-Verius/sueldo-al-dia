const { sequelize, User } = require('./src/models');
const jwt = require('jsonwebtoken');

async function refreshToken() {
  try {
    await sequelize.authenticate();

    const email = process.argv[2];
    
    if (!email) {
      console.log('Uso: node refresh-token.js <email>');
      console.log('\nEjemplo: node refresh-token.js luis@abccorp.com');
      process.exit(1);
    }

    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      console.log(`Usuario ${email} no encontrado`);
      process.exit(1);
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role,
        employeeId: user.employeeId,
        kycStatus: user.kycStatus,
        companyId: user.companyId,
      },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    console.log('\nNuevo token generado:');
    console.log('='.repeat(60));
    console.log(token);
    console.log('='.repeat(60));
    console.log(`\nUsuario: ${user.name} (${user.email})`);
    console.log(`Role: ${user.role}`);
    console.log(`KYC Status: ${user.kycStatus}`);
    console.log(`Employee ID: ${user.employeeId || 'N/A'}`);
    console.log(`Company ID: ${user.companyId || 'N/A'}`);
    console.log('\nGuarda este token en localStorage con la clave "token"');

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

refreshToken();
