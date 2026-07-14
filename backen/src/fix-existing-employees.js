const { User, Employee } = require('./models');

async function fixExistingEmployees() {
  try {
    console.log('🔄 Buscando usuarios empleados sin employeeId...');

    const employees = await User.findAll({
      where: {
        role: 'empleado',
        employeeId: null,
      },
    });

    console.log(`📋 Encontrados ${employees.length} usuarios empleados sin registro`);

    for (const user of employees) {
      console.log(`\n👤 Procesando: ${user.email}`);

      // Crear registro de empleado
      const employee = await Employee.create({
        name: user.name,
        ci: user.ci || null,
        phone: user.phone || null,
        email: user.email,
        hireDate: new Date(),
        status: 'pendiente',
        salary: 0,
        daysWorked: 0,
        limitPct: 40,
      });

      // Actualizar usuario con employeeId
      await user.update({ employeeId: employee.id });

      console.log(`   ✅ Empleado creado con ID: ${employee.id}`);
    }

    console.log('\n✅ Proceso completado!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
    process.exit(1);
  }
}

fixExistingEmployees();
