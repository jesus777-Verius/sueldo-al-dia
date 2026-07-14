const bcrypt = require('bcryptjs');
const { sequelize } = require('./models');
const User = require('./models/User');
const Company = require('./models/Company');
const Employee = require('./models/Employee');
const Department = require('./models/Department');
const Transaction = require('./models/Transaction');
const GuaranteeFund = require('./models/GuaranteeFund');
const Notification = require('./models/Notification');
const PlatformConfig = require('./models/PlatformConfig');
const PaymentMethod = require('./models/PaymentMethod');
const Ticket = require('./models/Ticket');
const TicketMessage = require('./models/TicketMessage');
const Integration = require('./models/Integration');

async function seed() {
  try {
    await sequelize.sync({ force: true });
    console.log('Base de datos recreada');

    const hash = await bcrypt.hash('admin123', 10);

    // Platform config
    await PlatformConfig.create({
      commissionPct: 1.00,
      commissionFlat: 1.50,
      globalLimitPct: 40.00,
      maxTransactionAmount: 5000.00,
      minTransactionAmount: 1.00,
      platformStatus: 'operativa',
      processingMode: 'automatico',
      notifyCompanies: true,
    });

    // Super Admin
    await User.create({
      name: 'Admin Super',
      email: 'admin@sueldoaldia.com',
      password: hash,
      role: 'super_admin',
      status: 'activo',
    });

    // Empresa 1
    const empresa1 = await Company.create({
      rif: 'J-12345678-9',
      businessName: 'Corporación ABC, C.A.',
      commercialName: 'ABC Corp',
      sector: 'Tecnología',
      country: 'Venezuela',
      phone: '+58 212-5550101',
      email: 'info@abccorp.com',
      fiscalAddress: 'Av. Principal, Caracas',
      status: 'activa',
    });

    console.log('Empresa1 creada con ID:', empresa1.id);

    // Empresa 1 users
    await User.create({
      name: 'Carlos Gómez',
      email: 'carlos@abccorp.com',
      password: hash,
      role: 'empresa_admin',
      companyId: empresa1.id,
      status: 'activo',
    });

    console.log('Usuario Carlos creado con companyId:', empresa1.id);

    await User.create({
      name: 'María Rodríguez',
      email: 'maria@abccorp.com',
      password: hash,
      role: 'empresa_rrhh',
      companyId: empresa1.id,
      status: 'activo',
    });

    // Empresa 1 departments
    const deptSistemas = await Department.create({
      companyId: empresa1.id,
      name: 'Sistemas',
      limitPct: 40.00,
      budget: 50000.00,
      manager: 'Pedro López',
      color: '#3B82F6',
      icon: 'computer',
    });

    const deptAdmin = await Department.create({
      companyId: empresa1.id,
      name: 'Administración',
      limitPct: 30.00,
      budget: 30000.00,
      manager: 'Ana Martínez',
      color: '#10B981',
      icon: 'bar_chart',
    });

    // Empresa 1 employees (con cuenta de acceso vinculada)
    const luisUser = await User.create({
      name: 'Luis Pérez',
      email: 'luis@abccorp.com',
      password: hash,
      role: 'empleado',
      companyId: empresa1.id,
      phone: '+58 414-1112233',
      status: 'activo',
    });

    const emp1 = await Employee.create({
      companyId: empresa1.id,
      userId: luisUser.id,
      name: 'Luis Pérez',
      ci: 'V-12345678',
      email: 'luis@abccorp.com',
      phone: '+58 414-1112233',
      salary: 1200.00,
      daysWorked: 15,
      limitPct: 40.00,
      hireDate: '2024-01-15',
      active: true,
      status: 'activo',
      deptId: deptSistemas.id,
      position: 'Desarrollador Full Stack',
      paymentMethodType: 'PagoMovil',
      paymentBank: 'Banco de Venezuela',
      paymentPhone: '+58 414-1112233',
      paymentHolderId: 'V-12345678',
      paymentHolderName: 'Luis Pérez',
    });

    const anaUser = await User.create({
      name: 'Ana Torres',
      email: 'ana@abccorp.com',
      password: hash,
      role: 'empleado',
      companyId: empresa1.id,
      phone: '+58 414-4433221',
      status: 'activo',
    });

    const emp2 = await Employee.create({
      companyId: empresa1.id,
      userId: anaUser.id,
      name: 'Ana Torres',
      ci: 'V-87654321',
      email: 'ana@abccorp.com',
      phone: '+58 414-4433221',
      salary: 800.00,
      daysWorked: 12,
      limitPct: 35.00,
      hireDate: '2024-03-01',
      active: true,
      status: 'activo',
      deptId: deptAdmin.id,
      position: 'Asistente Administrativa',
      paymentMethodType: 'Transferencia',
      paymentBank: 'Banesco',
      paymentAccountNumber: '0134-0000-00-0000000000',
      paymentHolderId: 'V-87654321',
      paymentHolderName: 'Ana Torres',
    });

    // Empresa 1 guarantee fund
    await GuaranteeFund.create({
      companyId: empresa1.id,
      currentBalance: 10000.00,
      committedAmount: 0,
      minimumRequired: 5000.00,
    });

    // Empresa 1 transactions
    await Transaction.create({
      companyId: empresa1.id,
      employeeId: emp1.id,
      amountRequested: 200.00,
      commission: 1.50,
      amountSent: 198.50,
      method: 'PagoMovil',
      reference: 'REF-001',
      status: 'paid',
      date: '2026-05-15',
      time: '10:30:00',
    });

    await Transaction.create({
      companyId: empresa1.id,
      employeeId: emp2.id,
      amountRequested: 100.00,
      commission: 1.50,
      amountSent: 98.50,
      method: 'Transferencia',
      reference: 'REF-002',
      status: 'pending',
      date: '2026-06-01',
      time: '14:00:00',
    });

    // Empresa 2
    const empresa2 = await Company.create({
      rif: 'J-98765432-1',
      businessName: 'Servicios Generales XYZ, C.A.',
      commercialName: 'XYZ Servicios',
      sector: 'Servicios',
      country: 'Venezuela',
      phone: '+58 414-5550202',
      email: 'contacto@xyzservicios.com',
      fiscalAddress: 'Calle 5, Maracaibo',
      status: 'activa',
    });

    await User.create({
      name: 'Roberto Díaz',
      email: 'roberto@xyzservicios.com',
      password: hash,
      role: 'empresa_admin',
      companyId: empresa2.id,
      status: 'activo',
    });

    await GuaranteeFund.create({
      companyId: empresa2.id,
      currentBalance: 5000.00,
      committedAmount: 0,
      minimumRequired: 2000.00,
    });

    // Operator
    await User.create({
      name: 'Operador 1',
      email: 'operador@sueldoaldia.com',
      password: hash,
      role: 'operador',
      status: 'activo',
    });

    // Notifications for empresa1
    await Notification.create({
      companyId: empresa1.id,
      type: 'pago',
      icon: 'payments',
      title: 'Pago procesado',
      description: 'El adelanto de Luis Pérez fue procesado exitosamente',
      time: '10:30 AM',
      date: '2026-05-15',
      read: true,
    });

    await Notification.create({
      companyId: empresa1.id,
      type: 'empleado',
      icon: 'person',
      title: 'Nuevo empleado registrado',
      description: 'Se ha registrado un nuevo empleado en el sistema',
      time: '9:00 AM',
      date: '2026-05-14',
      read: false,
    });

    // Empresa 1 payment methods
    await PaymentMethod.create({
      companyId: empresa1.id,
      type: 'PagoMovil',
      bank: 'Banco de Venezuela',
      phone: '+58 414-1112233',
      holderId: 'J-12345678-9',
      holderName: 'Corporación ABC, C.A.',
      status: 'verified',
    });

    await PaymentMethod.create({
      companyId: empresa1.id,
      type: 'Transferencia',
      bank: 'Banesco',
      accountNumber: '0134-0000-00-0000000000',
      holderId: 'J-12345678-9',
      holderName: 'Corporación ABC, C.A.',
      status: 'pending',
    });

    // Empresa 1 integration
    await Integration.create({
      companyId: empresa1.id,
      endpoint: 'https://nomina.abccorp.com/api',
      apiKey: 'sk_test_abc_1234567890',
      status: 'connected',
      lastSyncAt: new Date(),
      notificationSettings: JSON.stringify({ email: true, sync: true, errors: true, reports: false }),
      preferences: JSON.stringify({ payFrequency: 'quincenal', withdrawLimit: 40, minWithdraw: 10, maxTransaction: 500 }),
    });

    // Empresa 1 tickets
    const ticket1 = await Ticket.create({
      companyId: empresa1.id,
      subject: 'Consulta sobre fondo de garantía',
      status: 'open',
      priority: 'media',
      date: '2026-06-10',
    });

    await TicketMessage.create({
      ticketId: ticket1.id,
      from: 'Carlos Gómez',
      text: '¿Cómo puedo aumentar el monto mínimo requerido del fondo?',
      time: '09:15:00',
    });

    await TicketMessage.create({
      ticketId: ticket1.id,
      from: 'Soporte',
      text: 'Puede ajustarlo desde la sección Fondo de Garantía. Le enviaremos una guía.',
      time: '09:40:00',
    });

    const ticket2 = await Ticket.create({
      companyId: empresa1.id,
      subject: 'Error al cargar nómina por CSV',
      status: 'inProgress',
      priority: 'alta',
      date: '2026-06-18',
    });

    await TicketMessage.create({
      ticketId: ticket2.id,
      from: 'María Rodríguez',
      text: 'El archivo CSV no se procesa, aparece un error de formato.',
      time: '14:20:00',
    });

    console.log('Seed completado exitosamente');
    console.log('');
    console.log('Credenciales de prueba:');
    console.log('  Admin:     admin@sueldoaldia.com / admin123');
    console.log('  Operador:  operador@sueldoaldia.com / admin123');
    console.log('  Empresa:   carlos@abccorp.com / admin123');
    console.log('  RRHH:      maria@abccorp.com / admin123');
    console.log('  Empleado:  luis@abccorp.com / admin123');
    console.log('  Empleado:  ana@abccorp.com / admin123');

    process.exit(0);
  } catch (err) {
    console.error('Error en seed:', err);
    process.exit(1);
  }
}

seed();
