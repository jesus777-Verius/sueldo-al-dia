const { sequelize, User, Company, Employee, Department, Transaction, GuaranteeFund, FundMovement, Notification } = require('./src/models');
const bcrypt = require('bcryptjs');

// 20 empresas adicionales
const moreCompanies = [
  { business: 'Distribuidora Nacional Foods, C.A.', commercial: 'DistriFood', rif: 'J-41123456-7', sector: 'Distribución' },
  { business: 'Hotelera Premium Caribe, C.A.', commercial: 'HotelCaribe', rif: 'J-41234567-8', sector: 'Turismo' },
  { business: 'Agro Industrial del Llano, C.A.', commercial: 'AgroLlano', rif: 'J-41345678-9', sector: 'Agricultura' },
  { business: 'Textiles y Confecciones Modernas, C.A.', commercial: 'TexModa', rif: 'J-41456789-0', sector: 'Textil' },
  { business: 'Farmacéutica Nacional Plus, C.A.', commercial: 'FarmaPlus', rif: 'J-41567890-1', sector: 'Farmacia' },
  { business: 'Automotriz Centro Occidente, C.A.', commercial: 'AutoCentro', rif: 'J-41678901-2', sector: 'Automotriz' },
  { business: 'Editorial y Publicidad Digital, C.A.', commercial: 'EditDigital', rif: 'J-41789012-3', sector: 'Editorial' },
  { business: 'Ingeniería y Proyectos del Norte, C.A.', commercial: 'IngeNorte', rif: 'J-41890123-4', sector: 'Ingeniería' },
  { business: 'Seguros y Finanzas Integrales, C.A.', commercial: 'SegFinanz', rif: 'J-41901234-5', sector: 'Seguros' },
  { business: 'Inmobiliaria Metropol Capital, C.A.', commercial: 'InmoMetropol', rif: 'J-42012345-6', sector: 'Inmobiliaria' },
  { business: 'Restaurantes Gourmet Express, C.A.', commercial: 'GourExpress', rif: 'J-42123456-7', sector: 'Restaurantes' },
  { business: 'Laboratorios Clínicos Unidos, C.A.', commercial: 'LabUnidos', rif: 'J-42234567-8', sector: 'Laboratorio' },
  { business: 'Transporte de Carga Pesada, C.A.', commercial: 'CargaPesada', rif: 'J-42345678-9', sector: 'Transporte' },
  { business: 'Servicios Contables Profesionales, C.A.', commercial: 'ContaPro', rif: 'J-42456789-0', sector: 'Contabilidad' },
  { business: 'Centro Educativo Avanzado, C.A.', commercial: 'EduAvanza', rif: 'J-42567890-1', sector: 'Educación' },
  { business: 'Seguridad Industrial Total, C.A.', commercial: 'SegTotal', rif: 'J-42678901-2', sector: 'Seguridad' },
  { business: 'Medios Audiovisuales Digitales, C.A.', commercial: 'MediaDigit', rif: 'J-42789012-3', sector: 'Media' },
  { business: 'Asesoría Legal Corporativa, C.A.', commercial: 'LegalCorp', rif: 'J-42890123-4', sector: 'Legal' },
  { business: 'Limpieza y Mantenimiento Integral, C.A.', commercial: 'LimpIntegral', rif: 'J-42901234-5', sector: 'Servicios' },
  { business: 'Importadora Global Trading, C.A.', commercial: 'GlobalTrade', rif: 'J-43012345-6', sector: 'Importación' },
];

const firstNames = ['Carlos', 'María', 'José', 'Ana', 'Luis', 'Carmen', 'Pedro', 'Rosa', 'Juan', 'Elena', 'Miguel', 'Laura', 'Rafael', 'Isabel', 'Antonio', 'Diana', 'Francisco', 'Gabriela', 'Ricardo', 'Patricia', 'Fernando', 'Beatriz', 'Jorge', 'Daniela', 'Andrés', 'Valentina', 'Roberto', 'Sofía', 'Julio', 'Camila'];
const lastNames = ['García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Gómez', 'Díaz', 'Cruz', 'Morales', 'Reyes', 'Ortiz', 'Gutiérrez', 'Silva', 'Castro', 'Vargas', 'Mendoza', 'Rojas', 'Delgado', 'Herrera', 'Medina', 'Aguilar', 'Vásquez', 'Romero'];
const departments = ['Ventas', 'Operaciones', 'Finanzas', 'RRHH', 'Tecnología', 'Marketing', 'Logística', 'Producción'];
const positions = ['Gerente', 'Supervisor', 'Analista', 'Asistente', 'Coordinador', 'Especialista', 'Jefe', 'Director'];

function randomName() {
  const first = firstNames[Math.floor(Math.random() * firstNames.length)];
  const last = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${first} ${last}`;
}

function randomCI() {
  const num = Math.floor(Math.random() * 30000000) + 5000000;
  return `V-${num}`;
}

function randomPhone() {
  const prefixes = ['0414', '0424', '0412', '0416', '0426'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(Math.random() * 9000000) + 1000000;
  return `${prefix}-${num}`;
}

function randomSalary() {
  return [400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 2500, 3000][Math.floor(Math.random() * 12)];
}

function randomDays() {
  return Math.floor(Math.random() * 13) + 3;
}

function randomDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().split('T')[0];
}

async function seedMassiveData() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos\n');
    console.log('🚀 INYECCIÓN MASIVA DE DATOS - FASE 2\n');
    console.log('═══════════════════════════════════════════════════════\n');

    let stats = {
      companies: 0,
      users: 0,
      operators: 0,
      employees: 0,
      transactions: 0,
      notifications: 0,
      fundMovements: 0,
    };

    // CREAR 20 EMPRESAS ADICIONALES
    for (let i = 0; i < moreCompanies.length; i++) {
      const companyData = moreCompanies[i];
      console.log(`📊 Creando empresa ${i + 1}/20: ${companyData.commercial}...`);

      const [company] = await Company.findOrCreate({
        where: { rif: companyData.rif },
        defaults: {
          businessName: companyData.business,
          commercialName: companyData.commercial,
          rif: companyData.rif,
          sector: companyData.sector,
          status: 'activa',
          kycStatus: 'approved',
          phone: randomPhone(),
          email: `contacto@${companyData.commercial.toLowerCase()}.com`,
        }
      });
      stats.companies++;

      // Fondo de garantía
      const fundAmount = 20000 + (i * 3000);
      const [fund] = await GuaranteeFund.findOrCreate({
        where: { companyId: company.id },
        defaults: {
          companyId: company.id,
          currentBalance: fundAmount,
          committedAmount: 0,
        }
      });

      // Crear movimiento inicial del fondo
      await FundMovement.create({
        fundId: fund.id,
        date: randomDate(30),
        type: 'deposit',
        concept: 'Depósito inicial del fondo de garantía',
        amount: fundAmount,
        resultingBalance: fundAmount,
      });
      stats.fundMovements++;

      // 3 usuarios por empresa
      const roles = [
        { role: 'empresa_admin', suffix: 'admin' },
        { role: 'empresa_rrhh', suffix: 'rrhh' },
        { role: 'empresa_viewer', suffix: 'viewer' },
      ];

      for (const roleData of roles) {
        const userName = randomName();
        const email = `${roleData.suffix}@${companyData.commercial.toLowerCase()}.com`;
        
        await User.findOrCreate({
          where: { email },
          defaults: {
            name: userName,
            email: email,
            password: await bcrypt.hash('password123', 10),
            role: roleData.role,
            companyId: company.id,
            kycStatus: 'approved',
          }
        });
        stats.users++;
      }

      // Operador
      const operatorEmail = `operador${11 + i}@sueldoaldia.com`;
      await User.findOrCreate({
        where: { email: operatorEmail },
        defaults: {
          name: randomName(),
          email: operatorEmail,
          password: await bcrypt.hash('password123', 10),
          role: 'operador',
          kycStatus: 'approved',
        }
      });
      stats.operators++;

      // Departamentos
      const deptIds = [];
      for (const deptName of departments) {
        const [dept] = await Department.findOrCreate({
          where: { companyId: company.id, name: deptName },
          defaults: { companyId: company.id, name: deptName, limitPct: 50 }
        });
        deptIds.push(dept.id);
      }

      // 30 empleados por empresa
      for (let j = 0; j < 30; j++) {
        const empName = randomName();
        const empCI = randomCI();
        const empEmail = `emp${j + 1}.${companyData.commercial.toLowerCase()}@corp.com`;

        const [empUser] = await User.findOrCreate({
          where: { email: empEmail },
          defaults: {
            name: empName,
            email: empEmail,
            password: await bcrypt.hash('password123', 10),
            role: 'empleado',
            companyId: company.id,
            kycStatus: 'approved',
          }
        });

        const [employee] = await Employee.findOrCreate({
          where: { companyId: company.id, ci: empCI },
          defaults: {
            companyId: company.id,
            name: empName,
            ci: empCI,
            email: empEmail,
            phone: randomPhone(),
            salary: randomSalary(),
            daysWorked: randomDays(),
            limitPct: 50,
            active: true,
            paymentMethodType: ['PagoMovil', 'Transferencia', 'Zelle'][Math.floor(Math.random() * 3)],
            paymentBank: '0102',
            paymentPhone: randomPhone(),
            paymentHolderId: empCI,
            paymentHolderName: empName,
          }
        });

        await empUser.update({ employeeId: employee.id });
        stats.employees++;

        // Crear 1-3 transacciones históricas por empleado
        const numTx = Math.floor(Math.random() * 3) + 1;
        for (let k = 0; k < numTx; k++) {
          const statuses = ['paid', 'paid', 'rejected', 'pending'];
          const status = statuses[Math.floor(Math.random() * statuses.length)];
          const amount = 30 + (Math.random() * 120);
          const daysAgo = Math.floor(Math.random() * 30) + 1;

          await Transaction.create({
            companyId: company.id,
            employeeId: employee.id,
            amountRequested: Number(amount.toFixed(2)),
            commission: 1.50,
            amountSent: Number((amount - 1.50).toFixed(2)),
            method: employee.paymentMethodType,
            reference: `REF-${Date.now()}${i}${j}${k}`,
            date: randomDate(daysAgo),
            time: `${String(Math.floor(Math.random() * 12) + 8).padStart(2, '0')}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}:00`,
            status: status,
            rejectionReason: status === 'rejected' ? 'Monto excede límite disponible' : null,
          });
          stats.transactions++;

          // Notificación al empleado
          if (status === 'paid') {
            await Notification.create({
              userId: empUser.id,
              type: 'success',
              title: '✅ Adelanto pagado',
              message: `Tu adelanto de $${amount.toFixed(2)} fue aprobado y pagado.`,
              read: Math.random() > 0.5,
            });
            stats.notifications++;
          } else if (status === 'rejected') {
            await Notification.create({
              userId: empUser.id,
              type: 'error',
              title: '❌ Solicitud rechazada',
              message: `Tu solicitud de $${amount.toFixed(2)} fue rechazada.`,
              read: Math.random() > 0.3,
            });
            stats.notifications++;
          }
        }

        // Notificación de bienvenida (solo algunos)
        if (j < 5) {
          await Notification.create({
            userId: empUser.id,
            type: 'info',
            title: '👋 Bienvenido a SueldoAlDía',
            message: 'Tu cuenta está activa. Puedes solicitar adelantos de nómina cuando lo necesites.',
            read: false,
          });
          stats.notifications++;
        }
      }

      // Notificaciones para la empresa
      const adminUser = await User.findOne({
        where: { companyId: company.id, role: 'empresa_admin' }
      });

      if (adminUser) {
        await Notification.create({
          companyId: company.id,
          type: 'sistema',
          icon: 'verified',
          title: 'Empresa activada',
          description: `${company.commercialName} ha sido verificada y activada en la plataforma.`,
          date: randomDate(25),
          time: '09:00:00',
          read: true,
        });

        await Notification.create({
          companyId: company.id,
          type: 'Pago',
          icon: 'pending_actions',
          title: 'Solicitudes pendientes',
          description: `Tienes solicitudes de adelanto pendientes de revisión.`,
          date: new Date().toISOString().split('T')[0],
          time: new Date().toTimeString().split(' ')[0],
          read: false,
        });
        stats.notifications += 2;
      }

      console.log(`   ✅ ${companyData.commercial}: 3 usuarios + 1 operador + 30 empleados + transacciones\n`);
    }

    console.log('═══════════════════════════════════════════════════════');
    console.log('🎉 INYECCIÓN MASIVA COMPLETADA');
    console.log('═══════════════════════════════════════════════════════\n');
    
    console.log('📊 NUEVOS DATOS AGREGADOS:');
    console.log(`   • Empresas: +${stats.companies}`);
    console.log(`   • Usuarios empresa: +${stats.users}`);
    console.log(`   • Operadores: +${stats.operators}`);
    console.log(`   • Empleados: +${stats.employees}`);
    console.log(`   • Transacciones: +${stats.transactions}`);
    console.log(`   • Notificaciones: +${stats.notifications}`);
    console.log(`   • Movimientos de fondo: +${stats.fundMovements}`);

    // Totales del sistema
    const totalCompanies = await Company.count();
    const totalUsers = await User.count();
    const totalEmployees = await Employee.count();
    const totalTransactions = await Transaction.count();

    console.log('\n📈 TOTALES DEL SISTEMA:');
    console.log(`   • Empresas: ${totalCompanies}`);
    console.log(`   • Usuarios totales: ${totalUsers}`);
    console.log(`   • Empleados: ${totalEmployees}`);
    console.log(`   • Transacciones: ${totalTransactions}`);

    const pendingTx = await Transaction.count({ where: { status: 'pending' } });
    const paidTx = await Transaction.count({ where: { status: 'paid' } });
    const rejectedTx = await Transaction.count({ where: { status: 'rejected' } });

    console.log('\n💰 TRANSACCIONES POR ESTADO:');
    console.log(`   • Pendientes: ${pendingTx}`);
    console.log(`   • Pagadas: ${paidTx}`);
    console.log(`   • Rechazadas: ${rejectedTx}`);

    console.log('\n👤 NUEVOS USUARIOS AGREGADOS:\n');
    console.log('📌 EMPRESAS (Administradores):');
    moreCompanies.slice(0, 10).forEach((c, i) => {
      console.log(`   ${i + 11}. admin@${c.commercial.toLowerCase()}.com / password123`);
    });

    console.log('\n📌 OPERADORES:');
    for (let i = 11; i <= 20; i++) {
      console.log(`   ${i}. operador${i}@sueldoaldia.com / password123`);
    }

    console.log('\n═══════════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

seedMassiveData();
