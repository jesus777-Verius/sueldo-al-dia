const { sequelize, User, Company, Employee, Department, Transaction, GuaranteeFund, FundMovement, Notification, PaymentMethod } = require('./src/models');

async function injectDemoData() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos\n');

    // Aprobar KYC de todos los usuarios empresa_admin
    await User.update(
      { kycStatus: 'approved' },
      { where: { role: 'empresa_admin' } }
    );
    console.log('✅ KYC aprobado para administradores de empresa\n');

    // Obtener empresa ABC Corp
    const abcCompany = await Company.findOne({ 
      where: { commercialName: 'ABC Corp' } 
    });

    if (!abcCompany) {
      console.log('❌ No se encontró ABC Corp');
      process.exit(1);
    }

    console.log(`📊 Trabajando con empresa: ${abcCompany.commercialName}\n`);

    // Crear departamentos si no existen
    const departments = [
      { name: 'Recursos Humanos', code: 'RRHH' },
      { name: 'Ventas', code: 'VEN' },
      { name: 'Operaciones', code: 'OPS' },
      { name: 'Tecnología', code: 'TI' },
      { name: 'Finanzas', code: 'FIN' },
    ];

    for (const dept of departments) {
      await Department.findOrCreate({
        where: { 
          companyId: abcCompany.id,
          code: dept.code 
        },
        defaults: {
          companyId: abcCompany.id,
          name: dept.name,
          code: dept.code,
          active: true,
        }
      });
    }
    console.log('✅ Departamentos creados\n');

    // Obtener departamentos
    const depts = await Department.findAll({ 
      where: { companyId: abcCompany.id } 
    });

    // Crear empleados adicionales
    const newEmployees = [
      {
        name: 'María González',
        ci: 'V-12345678',
        email: 'maria.gonzalez@abccorp.com',
        phone: '0414-1234567',
        salary: 800,
        daysWorked: 12,
        department: 'RRHH',
        position: 'Gerente de RRHH',
      },
      {
        name: 'Pedro Ramírez',
        ci: 'V-23456789',
        email: 'pedro.ramirez@abccorp.com',
        phone: '0424-2345678',
        salary: 600,
        daysWorked: 8,
        department: 'VEN',
        position: 'Ejecutivo de Ventas',
      },
      {
        name: 'Carmen Silva',
        ci: 'V-34567890',
        email: 'carmen.silva@abccorp.com',
        phone: '0412-3456789',
        salary: 750,
        daysWorked: 10,
        department: 'OPS',
        position: 'Supervisora de Operaciones',
      },
      {
        name: 'José Martínez',
        ci: 'V-45678901',
        email: 'jose.martinez@abccorp.com',
        phone: '0414-4567890',
        salary: 900,
        daysWorked: 14,
        department: 'TI',
        position: 'Desarrollador Senior',
      },
      {
        name: 'Laura Fernández',
        ci: 'V-56789012',
        email: 'laura.fernandez@abccorp.com',
        phone: '0424-5678901',
        salary: 700,
        daysWorked: 11,
        department: 'FIN',
        position: 'Analista Financiera',
      },
    ];

    let employeesCreated = 0;
    for (const empData of newEmployees) {
      // Buscar departamento
      const dept = depts.find(d => d.code === empData.department);
      
      // Verificar si el empleado ya existe
      const existing = await Employee.findOne({
        where: { 
          companyId: abcCompany.id,
          ci: empData.ci
        }
      });

      if (!existing) {
        // Crear usuario
        const user = await User.create({
          name: empData.name,
          email: empData.email,
          password: 'password123', // Será hasheado por el hook
          role: 'empleado',
          companyId: abcCompany.id,
          kycStatus: 'approved',
        });

        // Crear empleado
        const employee = await Employee.create({
          companyId: abcCompany.id,
          departmentId: dept ? dept.id : null,
          name: empData.name,
          ci: empData.ci,
          email: empData.email,
          phone: empData.phone,
          position: empData.position,
          salary: empData.salary,
          daysWorked: empData.daysWorked,
          limitPct: 50,
          active: true,
          paymentMethodType: 'PagoMovil',
          paymentBank: '0102',
          paymentPhone: empData.phone,
          paymentHolderId: empData.ci,
          paymentHolderName: empData.name,
        });

        // Vincular usuario con empleado
        await user.update({ employeeId: employee.id });

        employeesCreated++;
      }
    }
    console.log(`✅ ${employeesCreated} nuevos empleados creados\n`);

    // Actualizar fondo de garantía
    let fund = await GuaranteeFund.findOne({ 
      where: { companyId: abcCompany.id } 
    });

    if (!fund) {
      fund = await GuaranteeFund.create({
        companyId: abcCompany.id,
        initialBalance: 10000,
        currentBalance: 10000,
        committedAmount: 0,
        lastUpdateDate: new Date().toISOString().split('T')[0],
      });
      console.log('✅ Fondo de garantía creado: $10,000\n');
    } else {
      await fund.update({
        currentBalance: 10000,
        committedAmount: 0,
      });
      console.log('✅ Fondo de garantía actualizado: $10,000\n');
    }

    // Crear transacciones de ejemplo (historial)
    const employees = await Employee.findAll({ 
      where: { companyId: abcCompany.id, active: true },
      limit: 3
    });

    const transactionsData = [
      { status: 'paid', days: 2, amount: 50 },
      { status: 'paid', days: 1, amount: 75 },
      { status: 'rejected', days: 3, amount: 100 },
      { status: 'pending', days: 0, amount: 60 },
    ];

    let transactionsCreated = 0;
    for (let i = 0; i < Math.min(employees.length, transactionsData.length); i++) {
      const emp = employees[i];
      const txData = transactionsData[i];
      
      const date = new Date();
      date.setDate(date.getDate() - txData.days);
      const dateStr = date.toISOString().split('T')[0];

      await Transaction.create({
        companyId: abcCompany.id,
        employeeId: emp.id,
        amountRequested: txData.amount,
        commission: 1.50,
        amountSent: txData.amount - 1.50,
        method: 'PagoMovil',
        reference: `REF-${Date.now().toString().slice(-8)}`,
        date: dateStr,
        time: '10:30:00',
        status: txData.status,
        rejectionReason: txData.status === 'rejected' ? 'Monto excede el límite permitido' : null,
      });
      transactionsCreated++;
    }
    console.log(`✅ ${transactionsCreated} transacciones de ejemplo creadas\n`);

    // Crear notificaciones de ejemplo
    const adminUser = await User.findOne({ 
      where: { 
        companyId: abcCompany.id,
        role: 'empresa_admin'
      } 
    });

    const notifications = [
      {
        type: 'Pago',
        title: 'Nueva solicitud de adelanto',
        description: 'María González solicitó $50.00. Pendiente de revisión.',
        icon: 'pending_actions',
      },
      {
        type: 'pago',
        title: 'Adelanto pagado',
        description: 'Se pagó $73.50 a Pedro Ramírez vía PagoMóvil.',
        icon: 'payments',
      },
      {
        type: 'sistema',
        title: 'Fondo actualizado',
        description: 'El fondo de garantía fue actualizado a $10,000.00',
        icon: 'account_balance',
      },
    ];

    for (const notif of notifications) {
      await Notification.create({
        companyId: abcCompany.id,
        type: notif.type,
        icon: notif.icon,
        title: notif.title,
        description: notif.description,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toTimeString().split(' ')[0],
        read: false,
      });
    }
    console.log('✅ Notificaciones de ejemplo creadas\n');

    // Resumen final
    console.log('═══════════════════════════════════════════════════════');
    console.log('✅ DATOS INYECTADOS EXITOSAMENTE');
    console.log('═══════════════════════════════════════════════════════');
    console.log('\n👤 USUARIO ADMINISTRADOR:');
    console.log(`   Email: carlos@abccorp.com`);
    console.log(`   Contraseña: password123`);
    console.log(`   Empresa: ${abcCompany.commercialName}`);
    console.log(`   KYC: approved ✅`);
    
    const totalEmployees = await Employee.count({ where: { companyId: abcCompany.id } });
    const totalDepts = await Department.count({ where: { companyId: abcCompany.id } });
    const totalTx = await Transaction.count({ where: { companyId: abcCompany.id } });
    
    console.log('\n📊 ESTADÍSTICAS:');
    console.log(`   Empleados: ${totalEmployees}`);
    console.log(`   Departamentos: ${totalDepts}`);
    console.log(`   Transacciones: ${totalTx}`);
    console.log(`   Fondo de garantía: $${fund.currentBalance.toFixed(2)}`);
    console.log('\n═══════════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

injectDemoData();
