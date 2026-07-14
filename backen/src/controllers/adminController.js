const { User, Company, Transaction, Employee, PlatformConfig, AuditLog, GuaranteeFund, Ticket, TicketMessage, Notification, Department, PaymentMethod, Integration, SyncLog, Webhook, FundMovement } = require('../models');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const sequelize = require('../config/db');
const fs = require('fs');
const path = require('path');

const MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const mapStatusEs = (s) => ({ paid: 'Pagado', rejected: 'Rechazado', completed: 'Conciliado', approved: 'Aprobado' }[s] || 'Pendiente');

exports.getDashboard = async (req, res, next) => {
  try {
    const totalCompanies = await Company.count();
    const activeCompanies = await Company.count({ where: { status: 'activa' } });
    const totalOperators = await User.count({ where: { role: 'operador' } });
    const totalEmployees = await Employee.count();
    const totalTransactions = await Transaction.count();
    const pendingTransactions = await Transaction.count({ where: { status: 'pending' } });

    const mapStatus = (s) => {
      if (s === 'paid') return 'Pagado';
      if (s === 'rejected') return 'Rechazado';
      return 'Pendiente';
    };

    const recentRaw = await Transaction.findAll({
      order: [['createdAt', 'DESC']],
      limit: 10,
      include: [
        { model: Company, attributes: ['businessName'] },
        { model: Employee, attributes: ['name'] },
      ],
    });

    // Mapa de operadores para resolver nombres
    const operatorMap = {};
    const operatorList = await User.findAll({ where: { role: 'operador' }, attributes: ['id', 'name'] });
    operatorList.forEach((o) => { operatorMap[o.id] = o.name; });

    const recentTransactions = recentRaw.map((t) => {
      const rawDate = t.date || t.createdAt;
      let date = '';
      if (rawDate) {
        const d = new Date(rawDate);
        date = Number.isNaN(d.getTime())
          ? String(rawDate).slice(0, 10)
          : d.toISOString().slice(0, 10);
      }
      return {
        id: t.id,
        date,
        company: t.Company ? t.Company.businessName : '—',
        employee: t.Employee ? t.Employee.name : '—',
        amount: Number(t.amountSent) || 0,
        commission: Number(t.commission) || 0,
        operator: operatorMap[t.operatorId] || '—',
        status: mapStatus(t.status),
      };
    });

    const monthRaw = await Transaction.findAll({
      attributes: [
        [sequelize.fn('strftime', '%Y-%m', sequelize.col('date')), 'month'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'total'],
      ],
      group: [sequelize.fn('strftime', '%Y-%m', sequelize.col('date'))],
      order: [[sequelize.fn('strftime', '%Y-%m', sequelize.col('date')), 'DESC']],
      limit: 12,
      raw: true,
    });

    const transactionsByMonth = monthRaw.map((m) => ({
      month: m.month || '',
      count: Number(m.count) || 0,
      total: Number(m.total) || 0,
    }));

    const topCompaniesRaw = await Transaction.findAll({
      attributes: [
        'companyId',
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'total'],
      ],
      where: { status: 'paid' },
      group: ['Transaction.company_id', 'Company.id'],
      order: [[sequelize.fn('SUM', sequelize.col('amount_sent')), 'DESC']],
      limit: 5,
      include: [{ model: Company, attributes: ['businessName'] }],
    });

    const topCompanies = topCompaniesRaw.map((t) => ({
      id: t.companyId,
      name: t.Company ? t.Company.businessName : '—',
      total: Number(t.get('total')) || 0,
    }));

    const operatorUsers = await User.findAll({
      where: { role: 'operador' },
      attributes: ['id', 'name'],
    });

    const topOperatorsAll = await Promise.all(
      operatorUsers.map(async (u) => ({
        id: u.id,
        name: u.name,
        operations: await Transaction.count({ where: { operatorId: u.id } }),
      }))
    );

    const topOperators = topOperatorsAll
      .sort((a, b) => b.operations - a.operations)
      .slice(0, 5);

    res.json({
      stats: {
        totalCompanies,
        activeCompanies,
        totalOperators,
        totalEmployees,
        totalTransactions,
        pendingTransactions,
      },
      recentTransactions,
      transactionsByMonth,
      topCompanies,
      topOperators,
    });
  } catch (err) {
    next(err);
  }
};

// Analítica ampliada para el panel de administración
exports.getAnalytics = async (req, res, next) => {
  try {
    const config = await PlatformConfig.findOne();
    const commissionPct = config ? Number(config.commissionPct) : 1;

    // Serie de los últimos 6 meses: adelantos, comisiones, nº transacciones
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: MONTHS_ES[d.getMonth()] });
    }

    const allTx = await Transaction.findAll({
      attributes: ['status', 'amountSent', 'amountRequested', 'commission', 'date', 'method', 'createdAt'],
      raw: true,
    });

    const monthly = months.map((m) => {
      const inMonth = allTx.filter((t) => {
        const dd = (t.date || (t.createdAt && new Date(t.createdAt).toISOString().slice(0, 10)) || '').slice(0, 7);
        return dd === m.key;
      });
      const paid = inMonth.filter((t) => ['paid', 'completed'].includes(t.status));
      const advances = paid.reduce((s, t) => s + Number(t.amountSent || 0), 0);
      const commissions = paid.reduce((s, t) => s + Number(t.commission || 0), 0);
      return { month: m.label, advances: Number(advances.toFixed(2)), commissions: Number(commissions.toFixed(2)), count: inMonth.length };
    });

    // Distribución por estado
    const statusCounts = {};
    allTx.forEach((t) => { statusCounts[t.status] = (statusCounts[t.status] || 0) + 1; });
    const byStatus = Object.entries(statusCounts).map(([k, v]) => ({ status: mapStatusEs(k), key: k, count: v }));

    // Distribución por método de pago
    const methodCounts = {};
    allTx.forEach((t) => { methodCounts[t.method || 'PagoMovil'] = (methodCounts[t.method || 'PagoMovil'] || 0) + 1; });
    const byMethod = Object.entries(methodCounts).map(([k, v]) => ({ method: k, count: v }));

    // Empresas por sector y por estado
    const companies = await Company.findAll({ attributes: ['sector', 'status'], raw: true });
    const bySector = {};
    const byCompanyStatus = { activa: 0, pendiente: 0, suspendida: 0 };
    companies.forEach((c) => {
      const sec = c.sector || 'Otro';
      bySector[sec] = (bySector[sec] || 0) + 1;
      byCompanyStatus[c.status] = (byCompanyStatus[c.status] || 0) + 1;
    });

    // Totales de fondos de garantía en toda la plataforma
    const funds = await GuaranteeFund.findAll({ attributes: ['currentBalance', 'committedAmount'], raw: true });
    const fundTotals = funds.reduce((acc, f) => {
      acc.balance += Number(f.currentBalance || 0);
      acc.committed += Number(f.committedAmount || 0);
      return acc;
    }, { balance: 0, committed: 0 });
    fundTotals.available = fundTotals.balance - fundTotals.committed;

    // Métricas de adopción y tickets
    const totalEmployees = await Employee.count();
    const employeesWithTx = await Transaction.aggregate('employeeId', 'count', { distinct: true });
    const adoptionRate = totalEmployees > 0 ? Math.round((employeesWithTx / totalEmployees) * 100) : 0;

    const openTickets = await Ticket.count({ where: { status: { [Op.in]: ['abierto', 'en_proceso'] } } }).catch(() => 0);

    const paidTx = allTx.filter((t) => ['paid', 'completed'].includes(t.status));
    const totalAdvances = paidTx.reduce((s, t) => s + Number(t.amountSent || 0), 0);
    const totalCommissions = paidTx.reduce((s, t) => s + Number(t.commission || 0), 0);
    const avgTransaction = paidTx.length ? totalAdvances / paidTx.length : 0;

    res.json({
      commissionPct,
      monthly,
      byStatus,
      byMethod,
      bySector: Object.entries(bySector).map(([k, v]) => ({ sector: k, count: v })),
      byCompanyStatus,
      fundTotals: {
        balance: Number(fundTotals.balance.toFixed(2)),
        committed: Number(fundTotals.committed.toFixed(2)),
        available: Number(fundTotals.available.toFixed(2)),
      },
      adoptionRate,
      openTickets,
      totals: {
        advances: Number(totalAdvances.toFixed(2)),
        commissions: Number(totalCommissions.toFixed(2)),
        avgTransaction: Number(avgTransaction.toFixed(2)),
        paidCount: paidTx.length,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Monitor global de transacciones (con filtros)
exports.listTransactions = async (req, res, next) => {
  try {
    const { status, companyId, limit } = req.query;
    const where = {};
    if (status) where.status = status;
    if (companyId) where.companyId = companyId;

    const operatorList = await User.findAll({ where: { role: 'operador' }, attributes: ['id', 'name'] });
    const operatorMap = {};
    operatorList.forEach((o) => { operatorMap[o.id] = o.name; });

    const txs = await Transaction.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: Math.min(Number(limit) || 100, 300),
      include: [
        { model: Company, attributes: ['businessName', 'commercialName'] },
        { model: Employee, attributes: ['name', 'ci'] },
      ],
    });

    res.json(txs.map((t) => ({
      id: t.id,
      reference: t.reference,
      date: t.date || (t.createdAt && new Date(t.createdAt).toISOString().slice(0, 10)),
      time: t.time,
      company: t.Company ? (t.Company.commercialName || t.Company.businessName) : '—',
      employee: t.Employee ? t.Employee.name : '—',
      ci: t.Employee ? t.Employee.ci : '',
      amountRequested: Number(t.amountRequested) || 0,
      amountSent: Number(t.amountSent) || 0,
      commission: Number(t.commission) || 0,
      method: t.method,
      operator: operatorMap[t.operatorId] || '—',
      status: mapStatusEs(t.status),
      statusKey: t.status,
    })));
  } catch (err) {
    next(err);
  }
};

exports.listOperators = async (req, res, next) => {
  try {
    const operators = await User.findAll({
      where: { role: 'operador' },
      attributes: { exclude: ['password'] },
    });
    res.json(operators);
  } catch (err) {
    next(err);
  }
};

exports.createOperator = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const operator = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'operador',
    });

    const operatorData = operator.toJSON();
    delete operatorData.password;

    res.status(201).json({
      ...operatorData,
      operationsToday: 0,
      effectiveness: 0,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateOperatorStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const operator = await User.findByPk(id);
    if (!operator) return res.status(404).json({ error: 'Operador no encontrado' });

    await operator.update({ status });
    const operatorData = operator.toJSON();
    delete operatorData.password;

    res.json(operatorData);
  } catch (err) {
    next(err);
  }
};

exports.getConfig = async (req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) {
      config = await PlatformConfig.create({});
    }
    res.json(config);
  } catch (err) {
    next(err);
  }
};

exports.updateConfig = async (req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) {
      config = await PlatformConfig.create({});
    }

    await config.update(req.body);

    await AuditLog.create({
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Configuración global actualizada',
      detail: 'Se actualizó la configuración de la plataforma',
      type: 'config',
    });

    res.json(config);
  } catch (err) {
    next(err);
  }
};

// Gestión de usuarios y roles
exports.listAllUsers = async (req, res, next) => {
  try {
    const { role, status, kycStatus, companyId } = req.query;
    const where = {};
    
    if (role) where.role = role;
    if (status) where.status = status;
    if (kycStatus) where.kycStatus = kycStatus;
    if (companyId) where.companyId = companyId;

    const users = await User.findAll({
      where,
      attributes: { exclude: ['password', 'twoFactorSecret', 'resetToken', 'biometricPublicKey', 'biometricAuthenticatorData'] },
      include: [
        { 
          model: Company, 
          attributes: ['id', 'businessName', 'commercialName', 'rif', 'kycStatus'],
          required: false 
        },
        {
          model: Employee,
          attributes: ['id', 'name', 'ci', 'kycStatus'],
          required: false
        }
      ],
      order: [['createdAt', 'DESC']],
    });

    // Contar tickets abiertos por usuario
    const usersWithTickets = await Promise.all(users.map(async (u) => {
      const openTickets = await Ticket.count({
        where: {
          [Op.or]: [
            { employeeId: u.employeeId },
            { companyId: u.companyId }
          ],
          status: { [Op.in]: ['abierto', 'en_proceso'] }
        }
      }).catch(() => 0);

      return {
        ...u.toJSON(),
        openTickets,
        hasIssues: openTickets > 0 || u.kycStatus === 'rejected'
      };
    }));

    res.json(usersWithTickets);
  } catch (err) {
    next(err);
  }
};

exports.updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, status, kycStatus } = req.body;

    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const updates = {};
    if (role) updates.role = role;
    if (status) updates.status = status;
    if (kycStatus) {
      updates.kycStatus = kycStatus;
      if (kycStatus === 'approved') {
        updates.kycCompletedAt = new Date();
      }
    }

    await user.update(updates);

    await AuditLog.create({
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Usuario actualizado',
      detail: `Se actualizó el usuario ${user.email}: ${JSON.stringify(updates)}`,
      type: 'user_management',
      entityId: user.id,
    });

    const userData = user.toJSON();
    delete userData.password;

    res.json(userData);
  } catch (err) {
    next(err);
  }
};

// Listar empresas con filtros avanzados
exports.listCompaniesAdvanced = async (req, res, next) => {
  try {
    const { status, kycStatus, sector, search } = req.query;
    const where = {};
    
    if (status) where.status = status;
    if (kycStatus) where.kycStatus = kycStatus;
    if (sector) where.sector = sector;
    if (search) {
      where[Op.or] = [
        { businessName: { [Op.like]: `%${search}%` } },
        { commercialName: { [Op.like]: `%${search}%` } },
        { rif: { [Op.like]: `%${search}%` } }
      ];
    }

    const companies = await Company.findAll({
      where,
      include: [
        {
          model: Employee,
          attributes: [],
        }
      ],
      attributes: {
        include: [
          [sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('Employees.id'))), 'employeeCount']
        ]
      },
      group: ['Company.id'],
      order: [['createdAt', 'DESC']],
    });

    // Agregar estadísticas de transacciones
    const companiesWithStats = await Promise.all(companies.map(async (c) => {
      const currentMonth = new Date().toISOString().slice(0, 7);
      
      const monthlyTx = await Transaction.findAll({
        where: {
          companyId: c.id,
          status: { [Op.in]: ['paid', 'completed'] },
          date: { [Op.like]: `${currentMonth}%` }
        },
        attributes: [
          [sequelize.fn('SUM', sequelize.col('amount_sent')), 'adelantos'],
          [sequelize.fn('SUM', sequelize.col('commission')), 'comisiones'],
        ],
        raw: true
      });

      const stats = monthlyTx[0] || {};
      
      const openTickets = await Ticket.count({
        where: {
          companyId: c.id,
          status: { [Op.in]: ['abierto', 'en_proceso'] }
        }
      }).catch(() => 0);

      return {
        id: c.id,
        name: c.commercialName || c.businessName,
        businessName: c.businessName,
        rif: c.rif,
        sector: c.sector,
        status: c.status,
        kycStatus: c.kycStatus,
        kycCompletedAt: c.kycCompletedAt,
        employees: c.get('employeeCount') || 0,
        adelantos: Number(stats.adelantos || 0),
        comisiones: Number(stats.comisiones || 0),
        openTickets,
        hasIssues: openTickets > 0 || c.kycStatus === 'rejected',
        createdAt: c.createdAt
      };
    }));

    res.json(companiesWithStats);
  } catch (err) {
    next(err);
  }
};

// Estadísticas de verificación KYC
exports.getKYCStats = async (req, res, next) => {
  try {
    const companyKYC = await Company.findAll({
      attributes: [
        'kycStatus',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['kycStatus'],
      raw: true
    });

    const employeeKYC = await Employee.findAll({
      attributes: [
        'kycStatus',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['kycStatus'],
      raw: true
    });

    const userKYC = await User.findAll({
      attributes: [
        'kycStatus',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      where: {
        role: { [Op.in]: ['empresa_admin', 'empresa_rrhh', 'empleado'] }
      },
      group: ['kycStatus'],
      raw: true
    });

    const formatKYC = (data) => {
      const result = { pending: 0, in_review: 0, approved: 0, rejected: 0 };
      data.forEach(item => {
        result[item.kycStatus] = Number(item.count);
      });
      return result;
    };

    res.json({
      companies: formatKYC(companyKYC),
      employees: formatKYC(employeeKYC),
      users: formatKYC(userKYC),
      total: {
        pending: formatKYC(companyKYC).pending + formatKYC(employeeKYC).pending + formatKYC(userKYC).pending,
        in_review: formatKYC(companyKYC).in_review + formatKYC(employeeKYC).in_review + formatKYC(userKYC).in_review,
        approved: formatKYC(companyKYC).approved + formatKYC(employeeKYC).approved + formatKYC(userKYC).approved,
        rejected: formatKYC(companyKYC).rejected + formatKYC(employeeKYC).rejected + formatKYC(userKYC).rejected,
      }
    });
  } catch (err) {
    next(err);
  }
};

// Reportes avanzados
exports.getAdvancedReports = async (req, res, next) => {
  try {
    const { startDate, endDate, type } = req.query;
    
    const start = startDate ? new Date(startDate) : new Date(new Date().setMonth(new Date().getMonth() - 1));
    const end = endDate ? new Date(endDate) : new Date();
    
    const dateRange = {
      createdAt: {
        [Op.between]: [start, end]
      }
    };

    const transactions = await Transaction.findAll({
      where: dateRange,
      include: [
        { model: Company, attributes: ['businessName', 'commercialName', 'sector'] },
        { model: Employee, attributes: ['name', 'ci'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    const commissions = await Transaction.findAll({
      where: { ...dateRange, status: { [Op.in]: ['paid', 'completed'] } },
      attributes: [
        [sequelize.fn('SUM', sequelize.col('commission')), 'totalCommissions'],
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'totalAdvances'],
        [sequelize.fn('COUNT', sequelize.col('Transaction.id')), 'count']
      ],
      raw: true
    });

    const adoptionByCompany = await Company.findAll({
      attributes: [
        'id', 'businessName', 'commercialName',
        [sequelize.literal('(SELECT COUNT(DISTINCT e.id) FROM employees AS e WHERE e.company_id = Company.id)'), 'totalEmployees']
      ],
      include: [],
      group: ['Company.id']
    });

    const adoptionDetails = await Promise.all(adoptionByCompany.map(async (company) => {
      const totalEmployees = company.get('totalEmployees');
      const activeEmployees = await Employee.count({
        where: { companyId: company.id },
        include: [{ model: Transaction, required: true, where: { status: { [Op.in]: ['paid', 'completed'] } } }]
      });
      return {
        id: company.id,
        name: company.commercialName || company.businessName,
        totalEmployees,
        activeEmployees,
        adoptionRate: totalEmployees > 0 ? Math.round((activeEmployees / totalEmployees) * 100) : 0
      };
    }));

    const companiesStatus = await Company.findAll({
      attributes: ['status', [sequelize.fn('COUNT', sequelize.col('Company.id')), 'count']],
      group: ['status'], raw: true
    });

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyTransactions = await Transaction.findAll({
      where: { createdAt: { [Op.gte]: sixMonthsAgo }, status: { [Op.in]: ['paid', 'completed'] } },
      attributes: [
        [sequelize.fn('strftime', '%Y-%m', sequelize.col('created_at')), 'month'],
        [sequelize.fn('COUNT', sequelize.col('Transaction.id')), 'count'],
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'total'],
        [sequelize.fn('SUM', sequelize.col('commission')), 'commissions']
      ],
      group: [sequelize.fn('strftime', '%Y-%m', sequelize.col('created_at'))],
      order: [[sequelize.fn('strftime', '%Y-%m', sequelize.col('created_at')), 'ASC']],
      raw: true
    });

    const topCompaniesByRevenue = await Transaction.findAll({
      where: { ...dateRange, status: { [Op.in]: ['paid', 'completed'] } },
      attributes: [
        'companyId',
        [sequelize.fn('SUM', sequelize.col('commission')), 'totalCommissions'],
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'totalAdvances'],
        [sequelize.fn('COUNT', sequelize.col('Transaction.id')), 'transactionCount']
      ],
      include: [{ model: Company, attributes: ['businessName', 'commercialName', 'sector'] }],
      group: ['Transaction.company_id', 'Company.id'],
      order: [[sequelize.fn('SUM', sequelize.col('commission')), 'DESC']],
      limit: 10
    });

    res.json({
      period: { start, end },
      summary: {
        totalTransactions: transactions.length,
        totalCommissions: Number(commissions[0]?.totalCommissions || 0),
        totalAdvances: Number(commissions[0]?.totalAdvances || 0),
        avgTransactionValue: transactions.length > 0 ? Number((commissions[0]?.totalAdvances || 0) / transactions.length) : 0
      },
      companiesStatus: companiesStatus.map(s => ({ status: s.status, count: Number(s.count) })),
      adoptionByCompany: adoptionDetails,
      monthlyTrend: monthlyTransactions.map(m => ({
        month: m.month, count: Number(m.count), total: Number(m.total || 0), commissions: Number(m.commissions || 0)
      })),
      topCompanies: topCompaniesByRevenue.map(t => ({
        id: t.companyId,
        name: t.Company ? (t.Company.commercialName || t.Company.businessName) : '—',
        sector: t.Company?.sector || '—',
        commissions: Number(t.get('totalCommissions') || 0),
        advances: Number(t.get('totalAdvances') || 0),
        transactions: Number(t.get('transactionCount') || 0)
      })),
      transactions: type === 'detailed' ? transactions.map(t => ({
        id: t.id, date: t.createdAt,
        company: t.Company ? (t.Company.commercialName || t.Company.businessName) : '—',
        employee: t.Employee?.name || '—',
        amount: Number(t.amountSent || 0), commission: Number(t.commission || 0), status: t.status
      })) : []
    });
  } catch (err) {
    next(err);
  }
};

// ============ 2. TICKETS GLOBALES ============
exports.listAllTickets = async (req, res, next) => {
  try {
    const { status, type, search } = req.query;
    const where = {};
    if (status) where.status = status;
    if (search) {
      where[Op.or] = [
        { subject: { [Op.like]: `%${search}%` } },
        { id: { [Op.like]: `%${search}%` } }
      ];
    }

    const tickets = await Ticket.findAll({
      where,
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { model: TicketMessage }
      ],
      order: [['createdAt', 'DESC']],
      limit: 200
    });

    const operatorList = await User.findAll({ where: { role: 'operador' }, attributes: ['id', 'name'] });
    const operatorMap = {};
    operatorList.forEach(o => { operatorMap[o.id] = o.name; });

    const result = tickets.map(t => ({
      id: t.id,
      subject: t.subject,
      status: t.status,
      priority: t.priority,
      date: t.date || (t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 10) : ''),
      company: t.Company ? (t.Company.commercialName || t.Company.businessName) : '—',
      companyId: t.companyId,
      operator: operatorMap[t.operatorId] || null,
      operatorId: t.operatorId,
      messages: t.TicketMessages ? t.TicketMessages.length : 0,
      lastMessage: t.TicketMessages && t.TicketMessages.length > 0
        ? t.TicketMessages[t.TicketMessages.length - 1].text
        : '',
      isPlatform: t.subject && t.subject.startsWith('[PLATAFORMA]'),
      createdAt: t.createdAt
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.getTicketStats = async (req, res, next) => {
  try {
    const total = await Ticket.count();
    const open = await Ticket.count({ where: { status: 'open' } });
    const inProgress = await Ticket.count({ where: { status: 'inProgress' } });
    const resolved = await Ticket.count({ where: { status: 'resolved' } });
    const closed = await Ticket.count({ where: { status: 'closed' } });

    const allTickets = await Ticket.findAll({ attributes: ['id', 'createdAt', 'status'], raw: true });
    let totalResponseTime = 0;
    let respondedCount = 0;
    allTickets.forEach(t => {
      if (t.status !== 'open' && t.createdAt) {
        totalResponseTime += 1;
        respondedCount++;
      }
    });

    const byPriority = await Ticket.findAll({
      attributes: ['priority', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['priority'], raw: true
    });

    res.json({
      total, open, inProgress, resolved, closed,
      avgResponseHours: respondedCount > 0 ? Math.round(totalResponseTime / respondedCount * 24) : 0,
      byPriority: byPriority.map(p => ({ priority: p.priority, count: Number(p.count) }))
    });
  } catch (err) {
    next(err);
  }
};

exports.replyTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });

    const { text } = req.body;
    const message = await TicketMessage.create({
      ticketId: ticket.id,
      from: `Admin: ${req.user.name}`,
      text,
      time: new Date().toTimeString().split(' ')[0],
    });

    if (ticket.status === 'open') {
      await ticket.update({ status: 'inProgress', operatorId: req.user.id });
    }

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
};

// ============ 3. FONDOS DE GARANTÍA GLOBALES ============
exports.getAllFunds = async (req, res, next) => {
  try {
    const { status } = req.query;
    const funds = await GuaranteeFund.findAll({
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName', 'status'] }],
      order: [['createdAt', 'DESC']]
    });

    let result = funds.map(f => {
      const balance = Number(f.currentBalance || 0);
      const committed = Number(f.committedAmount || 0);
      const available = balance - committed;
      const minimum = Number(f.minimumRequired || 0);
      return {
        id: f.id,
        companyId: f.companyId,
        company: f.Company ? (f.Company.commercialName || f.Company.businessName) : '—',
        companyStatus: f.Company?.status,
        balance,
        committed,
        available,
        minimum,
        isLow: minimum > 0 && balance < minimum,
        isInsufficient: available < 0,
        fundId: f.id
      };
    });

    if (status === 'low') result = result.filter(f => f.isLow);
    if (status === 'insufficient') result = result.filter(f => f.isInsufficient);

    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.getFundStats = async (req, res, next) => {
  try {
    const funds = await GuaranteeFund.findAll({ raw: true });
    const totalBalance = funds.reduce((s, f) => s + Number(f.currentBalance || 0), 0);
    const totalCommitted = funds.reduce((s, f) => s + Number(f.committedAmount || 0), 0);
    const totalAvailable = totalBalance - totalCommitted;
    const lowFunds = funds.filter(f => {
      const min = Number(f.minimumRequired || 0);
      return min > 0 && Number(f.currentBalance || 0) < min;
    }).length;

    const recentMovements = await FundMovement.findAll({
      include: [{ model: GuaranteeFund, attributes: ['companyId'] }],
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    const companyIds = [...new Set(recentMovements.map(m => m.GuaranteeFund?.companyId).filter(Boolean))];
    const companies = await Company.findAll({ where: { id: companyIds }, attributes: ['id', 'businessName', 'commercialName'] });
    const companyMap = {};
    companies.forEach(c => { companyMap[c.id] = c.commercialName || c.businessName; });

    res.json({
      totalFunds: funds.length,
      totalBalance: Number(totalBalance.toFixed(2)),
      totalCommitted: Number(totalCommitted.toFixed(2)),
      totalAvailable: Number(totalAvailable.toFixed(2)),
      lowFunds,
      recentMovements: recentMovements.map(m => ({
        id: m.id,
        type: m.type,
        amount: Number(m.amount || 0),
        concept: m.concept,
        date: m.date,
        company: companyMap[m.GuaranteeFund?.companyId] || '—',
        createdAt: m.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
};

// ============ 4. EMPLEADOS GLOBALES ============
exports.getAllEmployees = async (req, res, next) => {
  try {
    const { companyId, kycStatus, active, search } = req.query;
    const where = {};
    if (companyId) where.companyId = companyId;
    if (kycStatus) where.kycStatus = kycStatus;
    if (active !== undefined && active !== '') where.active = active === 'true';
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { ci: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } }
      ];
    }

    const employees = await Employee.findAll({
      where,
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { model: User, attributes: ['id', 'kycStatus', 'status', 'lastAccess'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: 300
    });

    const empWithStats = await Promise.all(employees.map(async (e) => {
      const txCount = await Transaction.count({ where: { employeeId: e.id } });
      const totalWithdrawn = await Transaction.sum('amountSent', {
        where: { employeeId: e.id, status: { [Op.in]: ['paid', 'completed'] } }
      }).catch(() => 0);

      return {
        id: e.id,
        name: e.name,
        ci: e.ci,
        email: e.email,
        phone: e.phone,
        salary: Number(e.salary || 0),
        active: e.active,
        hireDate: e.hireDate,
        companyId: e.companyId,
        company: e.Company ? (e.Company.commercialName || e.Company.businessName) : '—',
        kycStatus: e.User?.kycStatus || 'pending',
        userStatus: e.User?.status || 'activo',
        lastAccess: e.User?.lastAccess,
        transactionCount: txCount,
        totalWithdrawn: Number(totalWithdrawn || 0),
        deptId: e.deptId
      };
    }));

    res.json(empWithStats);
  } catch (err) {
    next(err);
  }
};

exports.getEmployeeStats = async (req, res, next) => {
  try {
    const total = await Employee.count();
    const active = await Employee.count({ where: { active: true } });
    const inactive = total - active;

    const withCompany = await Employee.count({ where: { companyId: { [Op.ne]: null } } });
    const withoutCompany = total - withCompany;

    const kycApproved = await User.count({ where: { role: 'empleado', kycStatus: 'approved' } });
    const kycPending = await User.count({ where: { role: 'empleado', kycStatus: 'pending' } });
    const kycRejected = await User.count({ where: { role: 'empleado', kycStatus: 'rejected' } });

    res.json({
      total, active, inactive, withCompany, withoutCompany,
      kyc: { approved: kycApproved, pending: kycPending, rejected: kycRejected },
      activePct: total > 0 ? Math.round((active / total) * 100) : 0
    });
  } catch (err) {
    next(err);
  }
};

// ============ 5. CENTRO DE NOTIFICACIONES ============
exports.getAllNotifications = async (req, res, next) => {
  try {
    const { type, read } = req.query;
    const where = {};
    if (type) where.type = type;
    if (read !== undefined && read !== '') where.read = read === 'true';

    const notifications = await Notification.findAll({
      where,
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }],
      order: [['createdAt', 'DESC']],
      limit: 200
    });

    res.json(notifications.map(n => ({
      id: n.id,
      title: n.title,
      message: n.message || n.description,
      type: n.type,
      read: n.read,
      company: n.Company ? (n.Company.commercialName || n.Company.businessName) : 'Plataforma',
      companyId: n.companyId,
      createdAt: n.createdAt
    })));
  } catch (err) {
    next(err);
  }
};

exports.getNotificationStats = async (req, res, next) => {
  try {
    const total = await Notification.count();
    const unread = await Notification.count({ where: { read: false } });
    const read = total - unread;

    const byType = await Notification.findAll({
      attributes: ['type', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['type'], raw: true
    });

    res.json({
      total, unread, read,
      byType: byType.map(t => ({ type: t.type, count: Number(t.count) }))
    });
  } catch (err) {
    next(err);
  }
};

// ============ 6. SEGURIDAD ============
exports.getSecurityStats = async (req, res, next) => {
  try {
    const totalUsers = await User.count();
    const activeUsers = await User.count({ where: { status: 'activo' } });
    const suspendedUsers = await User.count({ where: { status: 'suspendido' } });
    const users2FA = await User.count({ where: { twoFactorEnabled: true } });

    const recentLogins = await User.findAll({
      where: { lastAccess: { [Op.ne]: null } },
      attributes: ['id', 'name', 'email', 'role', 'lastAccess', 'status'],
      order: [['lastAccess', 'DESC']],
      limit: 20
    });

    const securityLogs = await AuditLog.findAll({
      where: {
        [Op.or]: [
          { action: { [Op.like]: '%login%' } },
          { action: { [Op.like]: '%sesión%' } },
          { action: { [Op.like]: '%password%' } },
          { action: { [Op.like]: '%2FA%' } },
          { action: { [Op.like]: '%seguridad%' } },
          { type: 'auth' }
        ]
      },
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    const roleChanges = await AuditLog.findAll({
      where: { type: 'user_management' },
      order: [['createdAt', 'DESC']],
      limit: 20
    });

    res.json({
      totalUsers, activeUsers, suspendedUsers, users2FA,
      twoFAPct: totalUsers > 0 ? Math.round((users2FA / totalUsers) * 100) : 0,
      recentLogins: recentLogins.map(u => ({
        id: u.id, name: u.name, email: u.email, role: u.role,
        lastAccess: u.lastAccess, status: u.status
      })),
      securityLogs: securityLogs.map(l => ({
        id: l.id, userId: l.userId, userRole: l.userRole,
        action: l.action, detail: l.detail, type: l.type,
        ip: l.ip, createdAt: l.createdAt
      })),
      roleChanges: roleChanges.map(l => ({
        id: l.id, userId: l.userId, userRole: l.userRole,
        action: l.action, detail: l.detail,
        oldVal: l.oldVal, newVal: l.newVal, createdAt: l.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
};

// ============ 7. MÉTRICAS DE NEGOCIO ============
exports.getBusinessMetrics = async (req, res, next) => {
  try {
    const config = await PlatformConfig.findOne();
    const commissionPct = config ? Number(config.commissionPct) : 1;
    const commissionFlat = config ? Number(config.commissionFlat || 1.5) : 1.5;

    const allTx = await Transaction.findAll({ raw: true });
    const paidTx = allTx.filter(t => ['paid', 'completed'].includes(t.status));
    const rejectedTx = allTx.filter(t => t.status === 'rejected');

    const now = new Date();
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: MONTHS_ES[d.getMonth()] });
    }

    const monthlyRevenue = months.map(m => {
      const inMonth = paidTx.filter(t => {
        const dd = (t.date || (t.createdAt && new Date(t.createdAt).toISOString().slice(0, 10)) || '').slice(0, 7);
        return dd === m.key;
      });
      const commissions = inMonth.reduce((s, t) => s + Number(t.commission || 0), 0);
      const volume = inMonth.reduce((s, t) => s + Number(t.amountSent || 0), 0);
      return { month: m.label, key: m.key, revenue: Number(commissions.toFixed(2)), volume: Number(volume.toFixed(2)), count: inMonth.length };
    });

    const mrr = monthlyRevenue.length > 0 ? monthlyRevenue[monthlyRevenue.length - 1].revenue : 0;
    const prevMrr = monthlyRevenue.length > 1 ? monthlyRevenue[monthlyRevenue.length - 2].revenue : 0;
    const mrrGrowth = prevMrr > 0 ? Number((((mrr - prevMrr) / prevMrr) * 100).toFixed(1)) : 0;

    const totalCompanies = await Company.count();
    const activeCompanies = await Company.count({ where: { status: 'activa' } });
    const suspendedCompanies = await Company.count({ where: { status: 'suspendida' } });
    const churnRate = totalCompanies > 0 ? Number(((suspendedCompanies / totalCompanies) * 100).toFixed(1)) : 0;

    const totalEmployees = await Employee.count();
    const avgTransactionsPerEmployee = totalEmployees > 0 ? Number((paidTx.length / totalEmployees).toFixed(1)) : 0;
    const avgTxValue = paidTx.length > 0 ? Number((paidTx.reduce((s, t) => s + Number(t.amountSent || 0), 0) / paidTx.length).toFixed(2)) : 0;
    const rejectionRate = allTx.length > 0 ? Number(((rejectedTx.length / allTx.length) * 100).toFixed(1)) : 0;

    const companyRevenues = await Transaction.findAll({
      where: { status: { [Op.in]: ['paid', 'completed'] } },
      attributes: [
        'companyId',
        [sequelize.fn('SUM', sequelize.col('commission')), 'totalCommissions'],
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'totalVolume'],
        [sequelize.fn('COUNT', sequelize.col('Transaction.id')), 'txCount']
      ],
      include: [{ model: Company, attributes: ['businessName', 'commercialName', 'sector'] }],
      group: ['Transaction.company_id', 'Company.id'],
      order: [[sequelize.fn('SUM', sequelize.col('commission')), 'DESC']],
      limit: 10
    });

    res.json({
      mrr, mrrGrowth, commissionPct, commissionFlat,
      totalCompanies, activeCompanies, suspendedCompanies, churnRate,
      totalEmployees, avgTransactionsPerEmployee, avgTxValue,
      totalTransactions: allTx.length, paidTransactions: paidTx.length, rejectionRate,
      monthlyRevenue,
      topCompanies: companyRevenues.map(c => ({
        id: c.companyId,
        name: c.Company ? (c.Company.commercialName || c.Company.businessName) : '—',
        sector: c.Company?.sector || '—',
        revenue: Number(c.get('totalCommissions') || 0),
        volume: Number(c.get('totalVolume') || 0),
        transactions: Number(c.get('txCount') || 0)
      }))
    });
  } catch (err) {
    next(err);
  }
};

// ============ 8. INTEGRACIONES GLOBALES ============
exports.getAllIntegrations = async (req, res, next) => {
  try {
    const integrations = await Integration.findAll({
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { model: SyncLog, order: [['createdAt', 'DESC']], limit: 5 }
      ],
      order: [['createdAt', 'DESC']]
    });

    const webhooks = await Webhook.findAll({
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      integrations: integrations.map(i => ({
        id: i.id,
        companyId: i.companyId,
        company: i.Company ? (i.Company.commercialName || i.Company.businessName) : '—',
        endpoint: i.endpoint,
        status: i.status,
        lastSyncAt: i.lastSyncAt,
        syncLogs: i.SyncLogs ? i.SyncLogs.map(l => ({
          id: l.id, status: l.status, detail: l.detail,
          recordsCount: l.recordsCount, date: l.date || l.createdAt
        })) : []
      })),
      webhooks: webhooks.map(w => ({
        id: w.id,
        companyId: w.companyId,
        company: w.Company ? (w.Company.commercialName || w.Company.businessName) : '—',
        url: w.url,
        events: w.events,
        active: w.active
      }))
    });
  } catch (err) {
    next(err);
  }
};

exports.getIntegrationStats = async (req, res, next) => {
  try {
    const total = await Integration.count();
    const connected = await Integration.count({ where: { status: 'connected' } });
    const disconnected = await Integration.count({ where: { status: 'disconnected' } });
    const errorCount = await Integration.count({ where: { status: 'error' } });

    const totalCompanies = await Company.count();
    const withIntegration = total;
    const withoutIntegration = totalCompanies - withIntegration;

    const totalWebhooks = await Webhook.count();
    const activeWebhooks = await Webhook.count({ where: { active: true } });

    const recentErrors = await SyncLog.findAll({
      where: { status: 'error' },
      include: [{ model: Integration, include: [{ model: Company, attributes: ['businessName'] }] }],
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    res.json({
      total, connected, disconnected, errors: errorCount,
      withoutIntegration,
      totalWebhooks, activeWebhooks,
      connectionRate: total > 0 ? Math.round((connected / total) * 100) : 0,
      recentErrors: recentErrors.map(e => ({
        id: e.id, detail: e.detail, date: e.createdAt,
        company: e.Integration?.Company?.businessName || '—'
      }))
    });
  } catch (err) {
    next(err);
  }
};

// ============ 9. MÉTODOS DE PAGO GLOBALES ============
exports.getAllPaymentMethods = async (req, res, next) => {
  try {
    const { companyId, type } = req.query;
    const where = {};
    if (companyId) where.companyId = companyId;
    if (type) where.type = type;

    const methods = await PaymentMethod.findAll({
      where,
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }],
      order: [['createdAt', 'DESC']]
    });

    res.json(methods.map(m => ({
      id: m.id,
      companyId: m.companyId,
      company: m.Company ? (m.Company.commercialName || m.Company.businessName) : '—',
      type: m.type,
      bank: m.bank,
      accountNumber: m.accountNumber,
      phone: m.phone,
      holderName: m.holderName,
      status: m.status,
      createdAt: m.createdAt
    })));
  } catch (err) {
    next(err);
  }
};

exports.getPaymentMethodStats = async (req, res, next) => {
  try {
    const total = await PaymentMethod.count();
    const verified = await PaymentMethod.count({ where: { status: 'verified' } });
    const pending = total - verified;

    const byType = await PaymentMethod.findAll({
      attributes: ['type', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['type'], raw: true
    });

    const byBank = await PaymentMethod.findAll({
      attributes: ['bank', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      where: { bank: { [Op.ne]: null } },
      group: ['bank'],
      order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
      limit: 10,
      raw: true
    });

    const companiesWithMethods = await PaymentMethod.aggregate('companyId', 'count', { distinct: true });
    const totalCompanies = await Company.count();

    res.json({
      total, verified, pending,
      byType: byType.map(t => ({ type: t.type, count: Number(t.count) })),
      byBank: byBank.map(b => ({ bank: b.bank, count: Number(b.count) })),
      companiesWithMethods,
      companiesWithout: totalCompanies - companiesWithMethods
    });
  } catch (err) {
    next(err);
  }
};

// ============ 10. DEPARTAMENTOS GLOBALES ============
exports.getAllDepartments = async (req, res, next) => {
  try {
    const { companyId } = req.query;
    const where = {};
    if (companyId) where.companyId = companyId;

    const departments = await Department.findAll({
      where,
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { model: Employee, attributes: ['id', 'name', 'salary', 'active'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(departments.map(d => {
      const emps = d.Employees || [];
      const activeEmps = emps.filter(e => e.active);
      const totalSalary = activeEmps.reduce((s, e) => s + Number(e.salary || 0), 0);
      return {
        id: d.id,
        name: d.name,
        companyId: d.companyId,
        company: d.Company ? (d.Company.commercialName || d.Company.businessName) : '—',
        manager: d.manager,
        budget: Number(d.budget || 0),
        limitPct: Number(d.limitPct || 100),
        totalEmployees: emps.length,
        activeEmployees: activeEmps.length,
        totalSalary,
        color: d.color
      };
    }));
  } catch (err) {
    next(err);
  }
};

exports.getDepartmentStats = async (req, res, next) => {
  try {
    const total = await Department.count();
    const totalEmployees = await Employee.count();
    const departmentsWithEmployees = await Department.findAll({
      attributes: ['id'],
      include: [{ model: Employee, attributes: ['id'] }],
    });
    const occupied = departmentsWithEmployees.filter(d => d.Employees && d.Employees.length > 0).length;

    const byCompany = await Department.findAll({
      attributes: ['companyId', [sequelize.fn('COUNT', sequelize.col('Department.id')), 'count']],
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }],
      group: ['Department.company_id', 'Company.id'],
      order: [[sequelize.fn('COUNT', sequelize.col('Department.id')), 'DESC']],
      raw: true,
      nest: true
    });

    res.json({
      total, totalEmployees,
      avgEmployeesPerDept: total > 0 ? Number((totalEmployees / total).toFixed(1)) : 0,
      byCompany: byCompany.map(c => ({
        companyId: c.companyId,
        company: c.Company?.commercialName || c.Company?.businessName || '—',
        departmentCount: Number(c.count)
      }))
    });
  } catch (err) {
    next(err);
  }
};

// ============ 11. CONCILIACIÓN ============
exports.getReconciliation = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = {};
    if (status) where.status = status;

    const transactions = await Transaction.findAll({
      where,
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { model: Employee, attributes: ['id', 'name', 'ci'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: 200
    });

    res.json(transactions.map(t => ({
      id: t.id,
      date: t.date || (t.createdAt ? new Date(t.createdAt).toISOString().slice(0, 10) : ''),
      company: t.Company ? (t.Company.commercialName || t.Company.businessName) : '—',
      companyId: t.companyId,
      employee: t.Employee?.name || '—',
      employeeCI: t.Employee?.ci || '',
      amountRequested: Number(t.amountRequested || 0),
      amountSent: Number(t.amountSent || 0),
      commission: Number(t.commission || 0),
      method: t.method,
      status: t.status,
      operator: t.operatorId,
      createdAt: t.createdAt
    })));
  } catch (err) {
    next(err);
  }
};

exports.updateReconciliation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const tx = await Transaction.findByPk(id);
    if (!tx) return res.status(404).json({ error: 'Transacción no encontrada' });

    await tx.update({ status });

    await AuditLog.create({
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Conciliación actualizada',
      detail: `Transacción ${id} marcada como ${status}`,
      type: 'payment',
      entityId: id,
    });

    res.json(tx);
  } catch (err) {
    next(err);
  }
};

// ============ 12. SOLICITUDES DE DEMO ============
exports.getDemoRequests = async (req, res, next) => {
  try {
    const CONTACTS_FILE = path.join(__dirname, '..', '..', 'contact-requests.json');
    let contacts = [];
    if (fs.existsSync(CONTACTS_FILE)) {
      contacts = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
    }
    res.json(contacts);
  } catch (err) {
    next(err);
  }
};

exports.updateDemoRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const CONTACTS_FILE = path.join(__dirname, '..', '..', 'contact-requests.json');
    let contacts = [];
    if (fs.existsSync(CONTACTS_FILE)) {
      contacts = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
    }

    const idx = contacts.findIndex(c => c.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Solicitud no encontrada' });

    contacts[idx].status = status || contacts[idx].status;
    contacts[idx].notes = notes || contacts[idx].notes;
    contacts[idx].updatedAt = new Date().toISOString();

    fs.writeFileSync(CONTACTS_FILE, JSON.stringify(contacts, null, 2));

    await AuditLog.create({
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Solicitud de demo actualizada',
      detail: `Solicitud ${id}: status=${status}`,
      type: 'config',
    });

    res.json(contacts[idx]);
  } catch (err) {
    next(err);
  }
};

// ============ P1: EMPLOYEE CRUD GLOBAL ============
exports.createEmployee = async (req, res, next) => {
  try {
    const { companyId, name, ci, email, phone, salary, limitPct, deptId, hireDate } = req.body;
    if (!companyId || !name || !salary) return res.status(400).json({ error: 'companyId, name y salary son requeridos' });

    const employee = await Employee.create({ companyId, name, ci, email, phone, salary, limitPct: limitPct || 40, deptId, hireDate });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Empleado creado por admin', detail: `${name} en empresa ${companyId}`, type: 'employee', entityId: employee.id });
    res.status(201).json(employee);
  } catch (err) { next(err); }
};

exports.updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findByPk(id);
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    const { name, ci, email, phone, salary, limitPct, deptId, active, hireDate } = req.body;
    await employee.update({ name, ci, email, phone, salary, limitPct, deptId, active, hireDate });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Empleado actualizado por admin', detail: `Empleado ${id}`, type: 'employee', entityId: id });
    res.json(employee);
  } catch (err) { next(err); }
};

exports.getEmployeeHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findByPk(id, { include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }] });
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    const transactions = await Transaction.findAll({
      where: { employeeId: id },
      include: [{ model: Company, attributes: ['businessName'] }],
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    const totalWithdrawn = await Transaction.sum('amountSent', { where: { employeeId: id, status: { [Op.in]: ['paid', 'completed'] } } }).catch(() => 0);
    const totalCommission = await Transaction.sum('commission', { where: { employeeId: id, status: { [Op.in]: ['paid', 'completed'] } } }).catch(() => 0);

    res.json({
      employee: {
        id: employee.id, name: employee.name, ci: employee.ci, email: employee.email,
        phone: employee.phone, salary: Number(employee.salary), active: employee.active,
        hireDate: employee.hireDate, company: employee.Company?.businessName,
        limitPct: Number(employee.limitPct)
      },
      stats: {
        totalTransactions: transactions.length,
        totalWithdrawn: Number(totalWithdrawn || 0),
        totalCommission: Number(totalCommission || 0),
      },
      transactions: transactions.map(t => ({
        id: t.id, date: t.date || t.createdAt, amount: Number(t.amountSent || 0),
        commission: Number(t.commission || 0), status: t.status, method: t.method
      }))
    });
  } catch (err) { next(err); }
};

// ============ P1: TRANSACTION INTERVENTION ============
exports.payTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tx = await Transaction.findByPk(id);
    if (!tx) return res.status(404).json({ error: 'Transacción no encontrada' });
    if (tx.status !== 'approved' && tx.status !== 'pending') {
      return res.status(400).json({ error: 'Solo se pueden pagar transacciones pendientes o aprobadas' });
    }
    await tx.update({ status: 'paid', operatorId: req.user.id });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Transacción pagada por admin', detail: `TX ${id}: $${tx.amountSent}`, type: 'payment', entityId: id });
    res.json(tx);
  } catch (err) { next(err); }
};

exports.rejectTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const tx = await Transaction.findByPk(id);
    if (!tx) return res.status(404).json({ error: 'Transacción no encontrada' });
    await tx.update({ status: 'rejected', rejectionReason: reason || 'Rechazado por admin', operatorId: req.user.id });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Transacción rechazada por admin', detail: `TX ${id}: ${reason}`, type: 'payment', entityId: id });
    res.json(tx);
  } catch (err) { next(err); }
};

// ============ P1: PASSWORD RESET ============
exports.resetUserPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const crypto = require('crypto');
    const newPass = crypto.randomBytes(8).toString('hex');
    const hashedPassword = await bcrypt.hash(newPass, 10);
    await user.update({ password: hashedPassword });

    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Password reseteado por admin', detail: `Usuario ${user.email}`, type: 'auth', entityId: id });

    res.json({ message: 'Password reseteado', tempPassword: newPass });
  } catch (err) { next(err); }
};

// ============ P1: VINCULACION REQUESTS ============
exports.getVinculacionRequests = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = {};
    if (status) where.status = status;

    const requests = await EmployeeCompanyRequest.findAll({
      where,
      include: [
        { model: User, as: 'EmployeeUser', attributes: ['id', 'name', 'email'] },
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: 100
    });

    res.json(requests.map(r => ({
      id: r.id,
      employeeName: r.EmployeeUser?.name || '—',
      employeeEmail: r.EmployeeUser?.email || '—',
      company: r.Company ? (r.Company.commercialName || r.Company.businessName) : '—',
      companyId: r.companyId,
      status: r.status,
      createdAt: r.createdAt
    })));
  } catch (err) { next(err); }
};

exports.reviewVinculacionRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const request = await EmployeeCompanyRequest.findByPk(id);
    if (!request) return res.status(404).json({ error: 'Solicitud no encontrada' });
    await request.update({ status });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Solicitud vinculación revisada', detail: `Solicitud ${id}: ${status}`, type: 'config', entityId: id });
    res.json(request);
  } catch (err) { next(err); }
};

// ============ P2: USER DETAIL ============
exports.getUserDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: { exclude: ['password', 'twoFactorSecret', 'resetToken', 'biometricPublicKey', 'biometricAuthenticatorData'] },
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { model: Employee, attributes: ['id', 'name', 'ci', 'salary'] }
      ]
    });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const loginHistory = await AuditLog.findAll({
      where: { userId: id, type: 'auth' },
      order: [['createdAt', 'DESC']],
      limit: 20
    });

    let transactions = [];
    if (user.Employee) {
      transactions = await Transaction.findAll({
        where: { employeeId: user.Employee.id },
        order: [['createdAt', 'DESC']],
        limit: 20
      });
    }

    const tickets = await Ticket.findAll({
      where: { [Op.or]: [{ companyId: user.companyId }, { employeeId: user.employeeId }] },
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    res.json({
      user: user.toJSON(),
      loginHistory: loginHistory.map(l => ({ id: l.id, action: l.action, detail: l.detail, ip: l.ip, createdAt: l.createdAt })),
      transactions: transactions.map(t => ({ id: t.id, date: t.date, amount: Number(t.amountSent || 0), status: t.status, commission: Number(t.commission || 0) })),
      tickets: tickets.map(t => ({ id: t.id, subject: t.subject, status: t.status, createdAt: t.createdAt }))
    });
  } catch (err) { next(err); }
};

// ============ P2: SECURITY ACTIONS ============
exports.suspendUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    await user.update({ status: 'suspendido' });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Usuario suspendido', detail: `${user.email}`, type: 'auth', entityId: id });
    res.json({ message: 'Usuario suspendido' });
  } catch (err) { next(err); }
};

exports.activateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    await user.update({ status: 'activo' });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Usuario activado', detail: `${user.email}`, type: 'auth', entityId: id });
    res.json({ message: 'Usuario activado' });
  } catch (err) { next(err); }
};

exports.forceDisable2FA = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    await user.update({ twoFactorEnabled: false, twoFactorSecret: null });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: '2FA deshabilitado por admin', detail: `${user.email}`, type: 'auth', entityId: id });
    res.json({ message: '2FA deshabilitado' });
  } catch (err) { next(err); }
};

// ============ P2: SECURITY POLICIES ============
exports.getSecurityPolicies = async (req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) config = await PlatformConfig.create({});
    const policies = config.policies ? JSON.parse(config.policies) : {};
    res.json({
      enforce2FA: policies.enforce2FA || false,
      minPasswordLength: policies.minPasswordLength || 8,
      sessionTimeout: policies.sessionTimeout || 24,
      maxLoginAttempts: policies.maxLoginAttempts || 5,
      ipWhitelist: policies.ipWhitelist || [],
      blockedIPs: policies.blockedIPs || [],
    });
  } catch (err) { next(err); }
};

exports.updateSecurityPolicies = async (req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) config = await PlatformConfig.create({});
    const current = config.policies ? JSON.parse(config.policies) : {};
    const updated = { ...current, ...req.body };
    await config.update({ policies: JSON.stringify(updated) });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Políticas de seguridad actualizadas', detail: JSON.stringify(req.body), type: 'config' });
    res.json(updated);
  } catch (err) { next(err); }
};

// ============ P2: BIOMETRIC MONITORING ============
exports.getBiometricStats = async (req, res, next) => {
  try {
    const totalUsers = await User.count();
    const withBiometric = await User.count({ where: { biometricEnabled: true } });
    const with2FA = await User.count({ where: { twoFactorEnabled: true } });

    const biometricUsers = await User.findAll({
      where: { biometricEnabled: true },
      attributes: ['id', 'name', 'email', 'role', 'biometricEnabled', 'lastAccess'],
      include: [{ model: Company, attributes: ['businessName'] }],
      limit: 50
    });

    res.json({
      totalUsers, withBiometric, with2FA,
      biometricPct: totalUsers > 0 ? Math.round((withBiometric / totalUsers) * 100) : 0,
      users: biometricUsers.map(u => ({
        id: u.id, name: u.name, email: u.email, role: u.role,
        company: u.Company?.businessName || '—', lastAccess: u.lastAccess
      }))
    });
  } catch (err) { next(err); }
};

exports.removeBiometric = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    await user.update({ biometricEnabled: false, biometricCredentialId: null, biometricPublicKey: null, biometricAuthenticatorData: null });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Biométrico eliminado por admin', detail: `${user.email}`, type: 'auth', entityId: id });
    res.json({ message: 'Biométrico eliminado' });
  } catch (err) { next(err); }
};

// ============ P2: ANNOUNCEMENTS ============
exports.sendBroadcast = async (req, res, next) => {
  try {
    const { title, message, type, targetRoles, targetCompanyIds } = req.body;
    if (!title || !message) return res.status(400).json({ error: 'title y message son requeridos' });

    const whereClause = {};
    if (targetRoles && targetRoles.length > 0) {
      whereClause.role = { [Op.in]: targetRoles };
    }
    if (targetCompanyIds && targetCompanyIds.length > 0) {
      whereClause.companyId = { [Op.in]: targetCompanyIds };
    }

    const users = await User.findAll({ where: whereClause, attributes: ['id', 'companyId'] });
    const notifications = [];
    for (const user of users) {
      notifications.push({
        userId: user.id,
        companyId: user.companyId,
        type: type || 'sistema',
        title,
        message,
        read: false,
      });
    }

    if (notifications.length > 0) {
      await Notification.bulkCreate(notifications);
    }

    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Broadcast enviado', detail: `${title} → ${notifications.length} usuarios`, type: 'config' });

    res.json({ message: `Broadcast enviado a ${notifications.length} usuarios`, count: notifications.length });
  } catch (err) { next(err); }
};

// ============ P2: FORTNIGHT MANAGEMENT ============
exports.getFortnightSummary = async (req, res, next) => {
  try {
    const companies = await Company.findAll({
      where: { status: 'activa' },
      include: [
        { model: Transaction, attributes: ['id', 'amountSent', 'commission', 'status', 'date', 'createdAt'] }
      ],
      attributes: ['id', 'businessName', 'commercialName']
    });

    const result = companies.map(c => {
      const txs = (c.Transactions || []).filter(t => ['paid', 'completed'].includes(t.status));
      const totalVolume = txs.reduce((s, t) => s + Number(t.amountSent || 0), 0);
      const totalCommissions = txs.reduce((s, t) => s + Number(t.commission || 0), 0);
      return {
        id: c.id,
        name: c.commercialName || c.businessName,
        totalTransactions: txs.length,
        totalVolume: Number(totalVolume.toFixed(2)),
        totalCommissions: Number(totalCommissions.toFixed(2)),
      };
    });

    res.json(result);
  } catch (err) { next(err); }
};

// ============ P3: SYSTEM HEALTH ============
exports.getSystemHealth = async (req, res, next) => {
  try {
    const uptime = process.uptime();
    const memUsage = process.memoryUsage();
    const totalCompanies = await Company.count();
    const totalEmployees = await Employee.count();
    const totalUsers = await User.count();
    const totalTransactions = await Transaction.count();

    const recentErrors = await AuditLog.findAll({
      where: { action: { [Op.like]: '%error%' } },
      order: [['createdAt', 'DESC']],
      limit: 10
    });

    const lastTransaction = await Transaction.findOne({ order: [['createdAt', 'DESC']] });

    res.json({
      server: {
        uptime: Math.floor(uptime),
        uptimeFormatted: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`,
        memoryMB: Math.round(memUsage.heapUsed / 1024 / 1024),
        memoryTotalMB: Math.round(memUsage.heapTotal / 1024 / 1024),
        nodeVersion: process.version,
      },
      database: {
        totalCompanies, totalEmployees, totalUsers, totalTransactions,
        status: 'connected'
      },
      lastActivity: {
        lastTransaction: lastTransaction ? lastTransaction.createdAt : null,
        recentErrors: recentErrors.map(e => ({ action: e.action, detail: e.detail, date: e.createdAt }))
      }
    });
  } catch (err) { next(err); }
};

// ============ P3: FEATURE FLAGS ============
exports.getFeatureFlags = async (req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) config = await PlatformConfig.create({});
    const flags = config.featureFlags ? JSON.parse(config.featureFlags) : {
      biometricLogin: true,
      employeeSelfService: true,
      autoSettlement: false,
      advancedReports: true,
      bulkOperations: false,
      apiAccess: false,
    };
    res.json(flags);
  } catch (err) { next(err); }
};

exports.updateFeatureFlags = async (req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) config = await PlatformConfig.create({});
    await config.update({ featureFlags: JSON.stringify(req.body) });
    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Feature flags actualizados', detail: JSON.stringify(req.body), type: 'config' });
    res.json(req.body);
  } catch (err) { next(err); }
};

// ============ P3: IMPERSONATION ============
exports.impersonateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetUser = await User.findByPk(id, { attributes: { exclude: ['password'] } });
    if (!targetUser) return res.status(404).json({ error: 'Usuario no encontrado' });

    const jwt = require('jsonwebtoken');
    const { jwtSecret } = require('../config/auth');
    const token = jwt.sign({ id: targetUser.id, role: targetUser.role, impersonated: true, impersonator: req.user.id }, jwtSecret, { expiresIn: '2h' });

    await AuditLog.create({ userId: req.user.id, userRole: req.user.role, action: 'Impersonación iniciada', detail: `Admin impersonando a ${targetUser.email}`, type: 'auth', entityId: id });

    res.json({ token, user: { id: targetUser.id, name: targetUser.name, email: targetUser.email, role: targetUser.role } });
  } catch (err) { next(err); }
};

// ============ P3: BULK IMPORT/EXPORT ============
exports.exportAllData = async (req, res, next) => {
  try {
    const { entity } = req.query;
    let data = [];

    if (!entity || entity === 'companies') {
      const companies = await Company.findAll({ raw: true });
      data = data.concat(companies.map(c => ({ _entity: 'company', ...c })));
    }
    if (!entity || entity === 'employees') {
      const employees = await Employee.findAll({ raw: true });
      data = data.concat(employees.map(e => ({ _entity: 'employee', ...e })));
    }
    if (!entity || entity === 'users') {
      const users = await User.findAll({ attributes: { exclude: ['password', 'twoFactorSecret'] }, raw: true });
      data = data.concat(users.map(u => ({ _entity: 'user', ...u })));
    }

    res.json({ data, count: data.length });
  } catch (err) { next(err); }
};

// ============ P3: WEBHOOKS GLOBAL ============
exports.getAllWebhooks = async (req, res, next) => {
  try {
    const webhooks = await Webhook.findAll({
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }],
      order: [['createdAt', 'DESC']]
    });

    const syncLogs = await SyncLog.findAll({
      order: [['createdAt', 'DESC']],
      limit: 50,
      include: [{ model: Integration, include: [{ model: Company, attributes: ['businessName'] }] }]
    });

    res.json({
      webhooks: webhooks.map(w => ({
        id: w.id, url: w.url, events: w.events, active: w.active,
        company: w.Company ? (w.Company.commercialName || w.Company.businessName) : '—',
        companyId: w.companyId
      })),
      recentLogs: syncLogs.map(l => ({
        id: l.id, status: l.status, detail: l.detail, recordsCount: l.recordsCount,
        date: l.date || l.createdAt,
        company: l.Integration?.Company?.businessName || '—'
      }))
    });
  } catch (err) { next(err); }
};

// ============ P3: DEDUCTION REPORTS ============
exports.getDeductionReports = async (req, res, next) => {
  try {
    const DeductionReport = require('../models/DeductionReport');
    const reports = await DeductionReport.findAll({
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }],
      order: [['createdAt', 'DESC']],
      limit: 100
    });

    res.json(reports.map(r => ({
      id: r.id, period: r.period, totalDeductions: Number(r.totalDeductions || 0),
      company: r.Company ? (r.Company.commercialName || r.Company.businessName) : '—',
      companyId: r.companyId, createdAt: r.createdAt
    })));
  } catch (err) { next(err); }
};
