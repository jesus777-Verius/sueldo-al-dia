const { Sequelize } = require('sequelize');
const sequelize = require('./config/db');

async function addSecuritySettingsColumns() {
  const queryInterface = sequelize.getQueryInterface();
  
  try {
    console.log('🔧 Agregando columnas de configuración de seguridad...');

    // Agregar columnas de notificaciones
    try {
      await queryInterface.addColumn('Users', 'email_notifications', {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      });
      console.log('✅ Columna email_notifications agregada');
    } catch (err) {
      if (!err.message.includes('already exists')) {
        throw err;
      }
      console.log('ℹ️ Columna email_notifications ya existe');
    }

    try {
      await queryInterface.addColumn('Users', 'push_notifications', {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      });
      console.log('✅ Columna push_notifications agregada');
    } catch (err) {
      if (!err.message.includes('already exists')) {
        throw err;
      }
      console.log('ℹ️ Columna push_notifications ya existe');
    }

    // Agregar columna de biometría
    try {
      await queryInterface.addColumn('Users', 'biometric_enabled', {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        allowNull: false,
      });
      console.log('✅ Columna biometric_enabled agregada');
    } catch (err) {
      if (!err.message.includes('already exists')) {
        throw err;
      }
      console.log('ℹ️ Columna biometric_enabled ya existe');
    }

    console.log('✅ Migración completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en migración:', error);
    process.exit(1);
  }
}

addSecuritySettingsColumns();
