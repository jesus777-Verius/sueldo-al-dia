// Migración para renombrar rejectionReason a rejection_reason
const sequelize = require('../config/db');

async function migrate() {
  try {
    console.log('Iniciando migración: renombrar columna rejectionReason a rejection_reason...');
    
    // SQLite no soporta RENAME COLUMN directamente, necesitamos recrear la tabla
    await sequelize.query(`
      -- Crear tabla temporal
      CREATE TABLE Transactions_backup AS SELECT * FROM Transactions;
      
      -- Eliminar tabla original
      DROP TABLE Transactions;
      
      -- Recrear tabla con el nombre correcto de columna
      CREATE TABLE Transactions (
        id TEXT PRIMARY KEY,
        company_id TEXT NOT NULL,
        employee_id TEXT NOT NULL,
        operator_id TEXT,
        amount_requested DECIMAL(12,2) NOT NULL,
        commission DECIMAL(12,2) DEFAULT 1.50,
        amount_sent DECIMAL(12,2),
        method TEXT DEFAULT 'PagoMovil',
        reference TEXT,
        status TEXT DEFAULT 'pending',
        date TEXT,
        time TEXT,
        rejection_reason TEXT,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL
      );
      
      -- Copiar datos de vuelta
      INSERT INTO Transactions (id, company_id, employee_id, operator_id, amount_requested, commission, amount_sent, method, reference, status, date, time, rejection_reason, created_at, updated_at)
      SELECT id, company_id, employee_id, operator_id, amount_requested, commission, amount_sent, method, reference, status, date, time, rejectionReason, created_at, updated_at
      FROM Transactions_backup;
      
      -- Eliminar tabla temporal
      DROP TABLE Transactions_backup;
    `);
    
    console.log('✓ Columna renombrada exitosamente');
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
