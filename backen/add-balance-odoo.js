const { sequelize, User, Employee } = require('./src/models');

async function addBalanceToOdoo() {
  try {
    await sequelize.authenticate();
    console.log('Conectado a la base de datos\n');

    // Buscar usuario odoo
    const user = await User.findOne({ 
      where: { email: 'lsssuisQ@abccorp.com' } 
    });

    if (!user) {
      console.log('Usuario odoo no encontrado');
      process.exit(1);
    }

    console.log(`Usuario encontrado: ${user.name} (${user.email})`);

    // Buscar empleado
    const employee = await Employee.findByPk(user.employeeId);

    if (!employee) {
      console.log('Empleado no encontrado');
      process.exit(1);
    }

    console.log('\n📊 ESTADO ACTUAL:');
    console.log('═══════════════════════════════════════');
    console.log(`Nombre: ${employee.name}`);
    console.log(`Salario: $${employee.salary}`);
    console.log(`Días trabajados: ${employee.daysWorked}`);
    console.log(`Límite: ${employee.limitPct}%`);

    // Calcular saldo actual
    const daily = employee.salary / 2 / 15;
    const accrued = daily * employee.daysWorked;
    const available = accrued * (employee.limitPct / 100);

    console.log(`\nSaldo devengado: $${accrued.toFixed(2)}`);
    console.log(`Disponible para adelanto: $${available.toFixed(2)}`);

    // Actualizar a valores que le den buen saldo
    await employee.update({
      salary: 1000,
      daysWorked: 14,
      limitPct: 50,
    });

    console.log('\n✅ NUEVO ESTADO:');
    console.log('═══════════════════════════════════════');
    console.log(`Salario: $1000`);
    console.log(`Días trabajados: 14`);
    console.log(`Límite: 50%`);

    // Calcular nuevo saldo
    const newDaily = 1000 / 2 / 15;
    const newAccrued = newDaily * 14;
    const newAvailable = newAccrued * 0.5;

    console.log(`\nSaldo devengado: $${newAccrued.toFixed(2)}`);
    console.log(`Disponible para adelanto: $${newAvailable.toFixed(2)}`);

    console.log('\n🎉 ¡Saldo agregado exitosamente!');
    console.log('═══════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

addBalanceToOdoo();
