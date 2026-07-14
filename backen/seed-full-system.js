const { sequelize, User, Company, Employee, Department, Transaction, GuaranteeFund, PaymentMethod } = require('./src/models');
const bcrypt = require('bcryptjs');

// Datos realistas para empresas
const companiesData = [
  { business: 'Inversiones Tech Solutions, C.A.', commercial: 'TechSol', rif: 'J-40123456-7', sector: 'Tecnología' },
  { business: 'Comercializadora Global S.R.L.', commercial: 'ComGlobal', rif: 'J-40234567-8', sector: 'Comercio' },
  { business: 'Construcciones del Este, C.A.', commercial: 'ConEste', rif: 'J-40345678-9', sector: 'Construcción' },
  { business: 'Servicios Médicos Integral, C.A.', commercial: 'MedIntegral', rif: 'J-40456789-0', sector: 'Salud' },
  { business: 'Alimentos y Bebidas Premium, C.A.', commercial: 'AliBebidas', rif: 'J-40567890-1', sector: 'Alimentos' },
  { business: 'Logística Express Venezuela, C.A.', commercial: 'LogExpress', rif: 'J-40678901-2', sector: 'Transporte' },
  { business: 'Consultoría Empresarial Pro, C.A.', commercial: 'ConsuPro', rif: 'J-40789012-3', sector: 'Consultoría' },
  { business: 'Manufactura Industrial del Centro, C.A.', commercial: 'ManufaCentro', rif: 'J-40890123-4', sector: 'Manufactura' },
  { business: 'Telecomunicaciones Digitales, C.A.', commercial: 'TeleDigital', rif: 'J-40901234-5', sector: 'Telecomunicaciones' },
  { business: 'Energía Renovable del Sur, C.A.', commercial: 'EnerSur', rif: 'J-41012345-6', sector: 'Energía' },
];

// Nombres realistas venezolanos
const firstNames = ['Carlos', 'María', 'José', 'Ana', 'Luis', 'Carmen', 'Pedro', 'Rosa', 'Juan', 'Elena', 'Miguel', 'Laura', 'Rafael', 'Isabel', 'Antonio', 'Diana', 'Francisco', 'Gabriela', 'Ricardo', 'Patricia'];
const lastNames = ['García', 'Rodríguez', 'González', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Ramírez', 'Torres', 'Flores', 'Rivera', 'Gómez', 'Díaz', 'Cruz', 'Morales', 'Reyes', 'Ortiz', 'Gutiérrez', 'Silva'];

const departments = ['Ventas', 'Operaciones', 'Finanzas', 'RRHH', 'Tecnología', 'Marketing'];
const positions = ['Gerente', 'Supervisor', 'Analista', 'Asistente', 'Coordinador', 'Especialista'];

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
  const salaries = [400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000];
  return salaries[Math.floor(Math.random() * salaries.length)];
}

function randomDaysWorked() {
  return Math.floor(Math.random() * 13) + 3; // 3-15 días
}

async function seedFullSystem() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conectado a la base de datos\n');
    console.log('🚀 Iniciando inyección masiva de datos...\n');
    console.log('═══════════════════════════════════════════════════════\n');

    let totalCompanies = 0;
    let totalUsers = 0;
    let totalEmployees = 0;
    let totalTransactions = 0;
    let totalOperators = 0;

    // CREAR 10 EMPRESAS
    for (let i = 0; i < companiesData.length; i++) {
      const companyData = companiesData[i];
      console.log(`📊 Creando empresa ${i + 1}/10: ${companyData.commercial}...`);

      // Crear empresa
      const [company] = await Company.findOrCreate({
        where: { rif: companyData.rif },
        defaults: {
          businessName: companyData.business,
          commercialName: companyData.commercial,
          rif: companyData.rif,
          sector: companyData.sector,
          status: 'activa',
          kycStatus: 'approved',
          address: `Av. Principal, Caracas`,
          phone: randomPhone(),
          email: `contacto@${companyData.commercial.toLowerCase()}.com`,
        }
      });
      totalCompanies++;

      // Crear fondo de garantía
      const fundAmount = 15000 + (i * 5000); // $15k - $60k
      await GuaranteeFund.findOrCreate({
        where: { companyId: company.id },
        defaults: {
          companyId: company.id,
          initialBalance: fundAmount,
          currentBalance: fundAmount,
          committedAmount: 0,
          lastUpdateDate: new Date().toISOString().split('T')[0],
        }
      });

      // Crear 3 usuarios por empresa (admin, rrhh, viewer)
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
        totalUsers++;
      }

      // Crear operador para esta empresa
      const operatorName = randomName();
      const operatorEmail = `operador${i + 1}@sueldoaldia.com`;
      
      await User.findOrCreate({
        where: { email: operatorEmail },
        defaults: {
          name: operatorName,
          email: operatorEmail,
          password: await bcrypt.hash('password123', 10),
          role: 'operador',
          kycStatus: 'approved',
        }
      });
      totalOperators++;

      // Crear 6 departamentos
      const deptIds = [];
      for (const deptName of departments) {
        const [dept] = await Department.findOrCreate({
          where: { 
            companyId: company.id,
            name: deptName 
          },
          defaults: {
            companyId: company.id,
            name: deptName,
            limitPct: 50,
          }
        });
        deptIds.push(dept.id);
      }

      // Crear 30 empleados por empresa
      for (let j = 0; j < 30; j++) {
        const empName = randomName();
        const empCI = randomCI();
        const empEmail = `empleado${j + 1}.${companyData.commercial.toLowerCase()}@empresa.com`;
        const empSalary = randomSalary();
        const empDays = randomDaysWorked();
        const empDept = deptIds[Math.floor(Math.random() * deptIds.length)];
        const empPosition = `${positions[Math.floor(Math.random() * positions.length)]} de ${departments[Math.floor(Math.random() * departments.length)]}`;

        // Crear usuario empleado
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

        // Crear empleado
        const [employee] = await Employee.findOrCreate({
          where: { 
            companyId: company.id,
            ci: empCI
          },
          defaults: {
            companyId: company.id,
            departmentId: empDept,
            name: empName,
            ci: empCI,
            email: empEmail,
            phone: randomPhone(),
            position: empPosition,
            salary: empSalary,
            daysWorked: empDays,
            limitPct: 50,
            active: true,
            paymentMethodType: 'PagoMovil',
            paymentBank: '0102',
            paymentPhone: randomPhone(),
            paymentHolderId: empCI,
            paymentHolderName: empName,
          }
        });

        // Vincular usuario con empleado
        await empUser.update({ employeeId: employee.id });
        totalEmployees++;

        // Crear 10 transacciones pendientes (una por cada 3 empleados)
        if (j < 10) {
          const daily = empSalary / 2 / 15;
          const accrued = daily * empDays;
          const maxAvailable = accrued * 0.5;
          const txAmount = Math.min(50 + (j * 10), maxAvailable * 0.8);

          await Transaction.create({
            companyId: company.id,
            employeeId: employee.id,
            amountRequested: Number(txAmount.toFixed(2)),
            commission: 1.50,
            amountSent: Number((txAmount - 1.50).toFixed(2)),
            method: 'PagoMovil',
            reference: `REF-${Date.now()}${i}${j}`,
            date: new Date().toISOString().split('T')[0],
            time: new Date().toTimeString().split(' ')[0],
            status: 'pending',
          });
          totalTransactions++;
        }
      }

      console.log(`   ✅ ${companyData.commercial}: 3 usuarios + 1 operador + 30 empleados + 10 transacciones\n`);
    }

    console.log('═══════════════════════════════════════════════════════');
    console.log('🎉 INYECCIÓN COMPLETADA EXITOSAMENTE');
    console.log('═══════════════════════════════════════════════════════\n');
    
    console.log('📊 RESUMEN GENERAL:');
    console.log(`   • Empresas creadas: ${totalCompanies}`);
    console.log(`   • Usuarios empresa (admin/rrhh/viewer): ${totalUsers}`);
    console.log(`   • Operadores: ${totalOperators}`);
    console.log(`   • Empleados: ${totalEmployees}`);
    console.log(`   • Transacciones pendientes: ${totalTransactions}`);
    console.log(`   • Total usuarios en sistema: ${totalUsers + totalOperators + totalEmployees}`);

    console.log('\n👤 USUARIOS DE PRUEBA:\n');
    console.log('📌 SUPER ADMIN:');
    console.log('   admin@sueldoaldia.com / password123\n');
    
    console.log('📌 EMPRESAS (Administradores):');
    companiesData.forEach((c, i) => {
      console.log(`   ${i + 1}. admin@${c.commercial.toLowerCase()}.com / password123 (${c.commercial})`);
    });

    console.log('\n📌 OPERADORES:');
    for (let i = 1; i <= 10; i++) {
      console.log(`   ${i}. operador${i}@sueldoaldia.com / password123`);
    }

    console.log('\n📌 EMPLEADOS (ejemplos):');
    console.log('   empleado1.techsol@empresa.com / password123');
    console.log('   empleado1.comglobal@empresa.com / password123');
    console.log('   empleado1.coneste@empresa.com / password123');
    console.log('   (300 empleados en total, todos con password123)\n');

    console.log('═══════════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

seedFullSystem();
