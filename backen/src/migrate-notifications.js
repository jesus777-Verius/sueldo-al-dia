const sequelize = require('./config/db');

async function migrateNotifications() {
  try {
    console.log('🔄 Iniciando migración de notificaciones...');

    // Verificar si userId ya existe (usar minúscula para SQLite)
    const [columns] = await sequelize.query(`PRAGMA table_info(notifications);`);
    const hasUserId = columns.some(col => col.name === 'user_id');
    const hasMessage = columns.some(col => col.name === 'message');

    console.log('📋 Columnas actuales:', columns.map(c => c.name).join(', '));

    if (!hasUserId) {
      await sequelize.query(`ALTER TABLE notifications ADD COLUMN user_id VARCHAR(255);`);
      console.log('✅ Columna user_id agregada');
    } else {
      console.log('ℹ️  Columna user_id ya existe');
    }

    if (!hasMessage) {
      await sequelize.query(`ALTER TABLE notifications ADD COLUMN message TEXT;`);
      console.log('✅ Columna message agregada');
    } else {
      console.log('ℹ️  Columna message ya existe');
    }

    console.log('✅ Migración completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en la migración:', error.message);
    console.error(error);
    process.exit(1);
  }
}

migrateNotifications();
