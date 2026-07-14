const { sequelize, User, Employee, Company } = require('./src/models');

async function assignCompanyToOdoo() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos\n');

    // Buscar usuario odoo
    const user = await User.findOne({ 
      where: { email: 'lsssuisQ@abccorp.com' } 
    });

    if (!user) {
      console.log('❌ Usuario odoo no encontrado');
      process.exit(1);
    }

    console.log(`📋 Usuario: ${user.name} (${user.email})`);
    console.log(`   CompanyId actual: ${user.companyId || 'NULL'}`);

    // Buscar empleado
    const employee = await Employee.findByPk(user.employeeId);

    if (!employee) {
      console.log('❌ Empleado no encontrado');
      process.exit(1);
    }

    console.log(`   EmployeeId: ${employee.id}`);
    console.log(`   CompanyId del empleado: ${employee.companyId || 'NULL'}\n`);

    // Buscar empresa ABC Corp (la primera que creamos)
    const company = await Company.findOne({
      where: { commercialName: 'ABC Corp' }
    });

    if (!company) {
      console.log('❌ Empresa ABC Corp no encontrada');
      process.exit(1);
    }

    console.log(`🏢 Asignando empresa: ${company.commercialName}`);
    console.log(`   ID: ${company.id}`);
    console.log(`   Estado: ${company.status}`);
    console.log(`   KYC: ${company.kycStatus}\n`);

    // Asignar empresa al usuario
    await user.update({ companyId: company.id });

    // Asignar empresa al empleado
    await employee.update({ companyId: company.id });

    console.log('✅ ASIGNACIÓN COMPLETADA\n');
    console.log('═══════════════════════════════════════');
    console.log(`Usuario: ${user.name}`);
    console.log(`Empresa: ${company.commercialName}`);
    console.log(`CompanyId: ${company.id}`);
    console.log('═══════════════════════════════════════\n');

    console.log('🎉 Ahora puede solicitar adelantos!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

assignCompanyToOdoo();
