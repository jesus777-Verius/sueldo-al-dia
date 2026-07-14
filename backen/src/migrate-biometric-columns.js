const { Sequelize } = require('sequelize');
const sequelize = require('./config/db');

async function addBiometricColumns() {
  const queryInterface = sequelize.getQueryInterface();
  
  try {
    console.log('🔧 Agregando columnas de biometría...');

    try {
      await queryInterface.addColumn('Users', 'biometric_credential_id', {
        type: Sequelize.TEXT,
        allowNull: true,
      });
      console.log('✅ Columna biometric_credential_id agregada');
    } catch (err) {
      if (!err.message.includes('already exists')) throw err;
      console.log('ℹ️ Columna biometric_credential_id ya existe');
    }

    try {
      await queryInterface.addColumn('Users', 'biometric_public_key', {
        type: Sequelize.TEXT,
        allowNull: true,
      });
      console.log('✅ Columna biometric_public_key agregada');
    } catch (err) {
      if (!err.message.includes('already exists')) throw err;
      console.log('ℹ️ Columna biometric_public_key ya existe');
    }

    try {
      await queryInterface.addColumn('Users', 'biometric_authenticator_data', {
        type: Sequelize.TEXT,
        allowNull: true,
      });
      console.log('✅ Columna biometric_authenticator_data agregada');
    } catch (err) {
      if (!err.message.includes('already exists')) throw err;
      console.log('ℹ️ Columna biometric_authenticator_data ya existe');
    }

    console.log('✅ Migración completada');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en migración:', error);
    process.exit(1);
  }
}

addBiometricColumns();
