const { sequelize, User, Employee, Transaction, Notification } = require('./src/models');

async function injectEmployeeData() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos\n');

    // Obtener todos los empleados con sus usuarios
    const employees = await Employee.findAll({
      where: { active: true },
      include: [{ 
        model: User, 
        as: 'EmployeeUser',
        required: false 
      }],
      limit: 10
    });

    console.log(`📊 Encontrados ${employees.length} empleados\n`);

    // Crear notificaciones para cada empleado
    let notificationsCreated = 0;
    for (const emp of employees) {
      if (!emp.EmployeeUser) continue;

      const notifications = [
        {
          type: 'success',
          title: '✅ Bienvenido a SueldoAlDía',
          message: 'Tu cuenta ha sido activada. Ya puedes solicitar adelantos de nómina.',
        },
        {
          type: 'info',
          title: '📊 Tu límite disponible',
          message: `Tienes disponible hasta el ${emp.limitPct}% de tu sueldo devengado para adelantos.`,
        },
      ];

      for (const notif of notifications) {
        const exists = await Notification.findOne({
          where: {
            userId: emp.EmployeeUser.id,
            title: notif.title
          }
        });

        if (!exists) {
          await Notification.create({
            userId: emp.EmployeeUser.id,
            type: notif.type,
            title: notif.title,
            message: notif.message,
            read: false,
          });
          notificationsCreated++;
        }
      }
    }

    console.log(`✅ ${notificationsCreated} notificaciones creadas para empleados\n`);

    // Crear transacciones históricas para algunos empleados
    const transactionStatuses = ['paid', 'paid', 'rejected'];
    let txCreated = 0;

    for (let i = 0; i < Math.min(employees.length, 3); i++) {
      const emp = employees[i];
      if (!emp.EmployeeUser) continue;

      const status = transactionStatuses[i];
      const amount = 50 + (i * 25);
      const daysAgo = i + 1;

      const date = new Date();
      date.setDate(date.getDate() - daysAgo);

      const tx = await Transaction.create({
        companyId: emp.companyId,
        employeeId: emp.id,
        amountRequested: amount,
        commission: 1.50,
        amountSent: amount - 1.50,
        method: 'PagoMovil',
        reference: `REF-${Date.now()}${i}`,
        date: date.toISOString().split('T')[0],
        time: '14:30:00',
        status: status,
        rejectionReason: status === 'rejected' ? 'Monto excede el límite diario' : null,
      });

      // Crear notificación sobre la transacción
      if (status === 'paid') {
        await Notification.create({
          userId: emp.EmployeeUser.id,
          type: 'success',
          title: '✅ Adelanto pagado',
          message: `Tu adelanto de $${amount.toFixed(2)} fue aprobado. Recibirás $${(amount - 1.50).toFixed(2)} en tu cuenta.`,
          read: true,
        });
      } else if (status === 'rejected') {
        await Notification.create({
          userId: emp.EmployeeUser.id,
          type: 'error',
          title: '❌ Solicitud rechazada',
          message: `Tu solicitud de $${amount.toFixed(2)} fue rechazada. Motivo: Monto excede el límite diario.`,
          read: true,
        });
      }

      txCreated++;
    }

    console.log(`✅ ${txCreated} transacciones históricas creadas\n`);

    // Resumen
    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ DATOS DE EMPLEADOS INYECTADOS');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`\n📊 Empleados activos: ${employees.length}`);
    console.log(`📬 Notificaciones creadas: ${notificationsCreated}`);
    console.log(`💰 Transacciones históricas: ${txCreated}`);
    
    console.log('\n👥 USUARIOS DE PRUEBA (Empleados):');
    console.log('   Email: luis@abccorp.com - Password: password123');
    console.log('   Email: ana@abccorp.com - Password: password123');
    console.log('   Email: maria.gonzalez@abccorp.com - Password: password123');
    console.log('   Email: pedro.ramirez@abccorp.com - Password: password123');
    console.log('   (Todos tienen KYC aprobado ✅)\n');
    console.log('═══════════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

injectEmployeeData();
