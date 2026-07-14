const sequelize = require('./config/db');

async function migrateEmployeeCompanyNullable() {
  try {
    console.log('🔄 Haciendo company_id nullable en employees...');

    // En SQLite no se puede modificar columnas directamente
    // Necesitamos recrear la tabla

    // 0. Limpiar tabla temporal si existe
    try {
      await sequelize.query(`DROP TABLE IF EXISTS employees_new;`);
      console.log('🧹 Limpiado tabla temporal previa');
    } catch (e) {
      // Ignorar si no existe
    }

    // 1. Crear tabla temporal con TODAS las columnas
    await sequelize.query(`
      CREATE TABLE employees_new (
        id UUID PRIMARY KEY,
        company_id UUID,
        user_id UUID,
        name VARCHAR(255) NOT NULL,
        ci VARCHAR(255),
        email VARCHAR(255),
        phone VARCHAR(255),
        salary DECIMAL(12, 2) NOT NULL,
        days_worked INTEGER DEFAULT 0,
        limit_pct DECIMAL(5, 2) DEFAULT 40,
        hire_date DATE,
        active TINYINT(1) DEFAULT 1,
        dept_id UUID,
        payment_method_type TEXT,
        payment_bank VARCHAR(255),
        payment_account_number VARCHAR(255),
        payment_phone VARCHAR(255),
        payment_holder_id VARCHAR(255),
        payment_holder_name VARCHAR(255),
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL
      );
    `);

    // 2. Copiar datos
    await sequelize.query(`
      INSERT INTO employees_new 
      SELECT * FROM employees;
    `);

    // 3. Eliminar tabla vieja
    await sequelize.query(`DROP TABLE employees;`);

    // 4. Renombrar tabla nueva
    await sequelize.query(`ALTER TABLE employees_new RENAME TO employees;`);

    console.log('✅ Migración completada - company_id ahora es nullable');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en la migración:', error.message);
    console.error(error);
    process.exit(1);
  }
}

migrateEmployeeCompanyNullable();
