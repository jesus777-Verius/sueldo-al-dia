// Migración para agregar la columna rejection_reason a la tabla Transactions
const sequelize = require('../config/db');

async function migrate() {
  try {
    console.log('Iniciando migración: agregar columna rejection_reason...');
    
    // Verificar si la columna ya existe
    const [results] = await sequelize.query(`
      PRAGMA table_info(Transactions);
    `);
    
    const columnExists = results.some(col => col.name === 'rejectionReason' || col.name === 'rejection_reason');
    
    if (columnExists) {
      console.log('✓ La columna rejection_reason ya existe');
      return;
    }
    
    // Agregar la columna con nombre correcto en snake_case
    await sequelize.query(`
      ALTER TABLE Transactions ADD COLUMN rejection_reason TEXT;
    `);
    
    console.log('✓ Columna rejection_reason agregada exitosamente');
  } catch (error) {
    console.error('Error en la migración:', error);
    throw error;
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  migrate()
    .then(() => {
      console.log('Migración completada');
      process.exit(0);
    })
    .catch(err => {
      console.error('Migración falló:', err);
      process.exit(1);
    });
}

module.exports = migrate;
