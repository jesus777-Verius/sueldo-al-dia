const sequelize = require('./config/db');

async function migrateUserEmployee() {
  try {
    console.log('🔄 Iniciando migración de User...');

    // Verificar si las columnas ya existen
    const [columns] = await sequelize.query(`PRAGMA table_info(Users);`);
    const hasEmployeeId = columns.some(col => col.name === 'employeeId');
    const hasCi = columns.some(col => col.name === 'ci');
    const hasProfilePhoto = columns.some(col => col.name === 'profilePhoto');

    if (!hasEmployeeId) {
      await sequelize.query(`ALTER TABLE Users ADD COLUMN employeeId VARCHAR(255);`);
      console.log('✅ Columna employeeId agregada');
    } else {
      console.log('ℹ️  Columna employeeId ya existe');
    }

    if (!hasCi) {
      await sequelize.query(`ALTER TABLE Users ADD COLUMN ci VARCHAR(50);`);
      console.log('✅ Columna ci agregada');
    } else {
      console.log('ℹ️  Columna ci ya existe');
    }

    if (!hasProfilePhoto) {
      await sequelize.query(`ALTER TABLE Users ADD COLUMN profilePhoto TEXT;`);
      console.log('✅ Columna profilePhoto agregada');
    } else {
      console.log('ℹ️  Columna profilePhoto ya existe');
    }

    console.log('✅ Migración completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en la migración:', error.message);
    process.exit(1);
  }
}

migrateUserEmployee();
