const { sequelize, User, Company, EmployeeKYC, CompanyKYC, EmployeeCompanyRequest } = require('./models');

async function migrate() {
  try {
    console.log('🔄 Iniciando migración KYC...');

    // Agregar columnas a la tabla users
    await sequelize.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'pending' CHECK(kyc_status IN ('pending', 'in_review', 'approved', 'rejected'));
    `).catch(() => {
      // Si falla (SQLite no soporta IF NOT EXISTS), intentar directamente
      return sequelize.query(`ALTER TABLE users ADD COLUMN kyc_status TEXT DEFAULT 'pending';`);
    });

    await sequelize.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS kyc_completed_at DATETIME;
    `).catch(() => {
      return sequelize.query(`ALTER TABLE users ADD COLUMN kyc_completed_at DATETIME;`);
    });

    console.log('✓ Columnas agregadas a tabla users');

    // Agregar columnas a la tabla companies
    await sequelize.query(`
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS kyc_status TEXT DEFAULT 'pending' CHECK(kyc_status IN ('pending', 'in_review', 'approved', 'rejected'));
    `).catch(() => {
      return sequelize.query(`ALTER TABLE companies ADD COLUMN kyc_status TEXT DEFAULT 'pending';`);
    });

    await sequelize.query(`
      ALTER TABLE companies ADD COLUMN IF NOT EXISTS kyc_completed_at DATETIME;
    `).catch(() => {
      return sequelize.query(`ALTER TABLE companies ADD COLUMN kyc_completed_at DATETIME;`);
    });

    console.log('✓ Columnas agregadas a tabla companies');

    // Crear nuevas tablas
    await EmployeeKYC.sync({ force: false });
    console.log('✓ Tabla employee_kyc creada');

    await CompanyKYC.sync({ force: false });
    console.log('✓ Tabla company_kyc creada');

    await EmployeeCompanyRequest.sync({ force: false });
    console.log('✓ Tabla employee_company_requests creada');

    console.log('✅ Migración completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en migración:', error);
    process.exit(1);
  }
}

migrate();
