const { Employee, Transaction, Company, Department, PlatformConfig, GuaranteeFund, Notification } = require('../models');
const { Op } = require('sequelize');

// Busca el empleado vinculado al usuario autenticado
async function findEmployee(userId, options = {}) {
  return Employee.findOne({ where: { userId }, ...options });
}

exports.getProfile = async (req, res, next) => {
  try {
    const employee = await findEmployee(req.user.id, {
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { model: Department, attributes: ['id', 'name'] },
      ],
    });
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });
    res.json(employee);
  } catch (err) {
    next(err);
  }
};

exports.getAvailableBalance = async (req, res, next) => {
  try {
    const employee = await findEmployee(req.user.id, {
      include: [{ model: Company, attributes: ['id', 'businessName'] }],
    });
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    const config = await PlatformConfig.findOne();
    const commissionFlat = config ? Number(config.commissionFlat) : 1.50;

    const { salary, daysWorked, limitPct } = employee;
    const daily = salary / 2 / 15;
    const accrued = daily * daysWorked;
    const available = Number((accrued * (limitPct / 100)).toFixed(2));

    res.json({
      available,
      salary: Number(salary),
      dailyRate: Number(daily.toFixed(2)),
      accrued: Number(accrued.toFixed(2)),
      limitPct: Number(limitPct),
      daysWorked,
      commissionFlat,
      name: employee.name,
      ci: employee.ci,
      phone: employee.phone,
      companyName: employee.Company?.businessName,
    });
  } catch (err) {
    next(err);
  }
};

exports.requestWithdraw = async (req, res, next) => {
  try {
    const employee = await findEmployee(req.user.id);
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    const { amount } = req.body;
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Monto inválido' });
    }

    const config = await PlatformConfig.findOne();
    const commissionFlat = config ? Number(config.commissionFlat) : 1.50;

    const daily = employee.salary / 2 / 15;
    const accrued = daily * employee.daysWorked;
    const maxAvailable = Number((accrued * (employee.limitPct / 100)).toFixed(2));

    if (Number(amount) > maxAvailable) {
      return res.status(400).json({ error: 'Monto solicitado excede el límite disponible' });
    }

    const pendingRequests = await Transaction.count({
      where: { employeeId: employee.id, status: 'pending' },
    });
    if (pendingRequests > 0) {
      return res.status(400).json({ error: 'Ya tienes una solicitud pendiente' });
    }

    // El fondo de garantía de la empresa debe cubrir el adelanto
    const fund = await GuaranteeFund.findOne({ where: { companyId: employee.companyId } });
    if (fund) {
      const fundAvailable = Number(fund.currentBalance) - Number(fund.committedAmount);
      if (Number(amount) - commissionFlat > fundAvailable) {
        return res.status(400).json({ error: 'Tu empresa no tiene fondo de garantía suficiente en este momento. Intenta más tarde.' });
      }
    }

    const reference = 'REF-' + Date.now().toString().slice(-8);

    const transaction = await Transaction.create({
      companyId: employee.companyId,
      employeeId: employee.id,
      amountRequested: amount,
      commission: commissionFlat,
      amountSent: Number((Number(amount) - commissionFlat).toFixed(2)),
      method: 'PagoMovil',
      reference,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0],
      status: 'pending',
    });

    // Notificar a la empresa que hay una nueva solicitud
    try {
      await Notification.create({
        companyId: employee.companyId,
        type: 'pago',
        icon: 'schedule',
        title: 'Nueva solicitud de adelanto',
        description: `${employee.name} solicitó un adelanto de $${Number(amount).toFixed(2)}.`,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toTimeString().split(' ')[0],
      });
    } catch (e) {
      console.error('No se pudo crear la notificación:', e.message);
    }

    res.status(201).json({
      id: transaction.id,
      ref: transaction.reference,
      amountRequested: Number(transaction.amountRequested),
      commission: Number(transaction.commission),
      amountSent: Number(transaction.amountSent),
      status: transaction.status,
      date: transaction.date,
    });
  } catch (err) {
    next(err);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const employee = await findEmployee(req.user.id);
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    const transactions = await Transaction.findAll({
      where: { employeeId: employee.id },
      order: [['createdAt', 'DESC']],
    });

    const history = transactions.map(t => ({
      id: t.id,
      ref: t.reference || t.id,
      date: t.date || (t.createdAt && t.createdAt.toISOString().split('T')[0]),
      monto: Number(t.amountSent || 0),
      amountRequested: Number(t.amountRequested || 0),
      commission: Number(t.commission || 0),
      method: t.method,
      status: t.status === 'paid' ? 'Pagado' : t.status === 'pending' ? 'Pendiente' : 'Rechazado',
    }));

    res.json(history);
  } catch (err) {
    next(err);
  }
};

// Obtener empleado por ID (solo si es el empleado autenticado)
exports.getEmployeeById = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    const employee = await Employee.findByPk(employeeId, {
      include: [
        { model: Company, attributes: ['id', 'businessName', 'commercialName', 'rif'] },
        { model: Department, attributes: ['id', 'name'] },
      ],
    });

    if (!employee) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }

    // Verificar que el empleado pertenece al usuario autenticado
    if (employee.userId && employee.userId !== req.user.id && req.user.employeeId !== employeeId) {
      return res.status(403).json({ error: 'No autorizado para ver este empleado' });
    }

    res.json({ data: employee });
  } catch (err) {
    next(err);
  }
};

// Actualizar datos del empleado
exports.updateEmployee = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    const employee = await Employee.findByPk(employeeId);

    if (!employee) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }

    // Verificar que el empleado pertenece al usuario autenticado
    if (employee.userId && employee.userId !== req.user.id && req.user.employeeId !== employeeId) {
      return res.status(403).json({ error: 'No autorizado para modificar este empleado' });
    }

    const { name, ci, phone, email, profilePhoto, paymentMethodType, paymentBank, paymentAccountNumber, paymentPhone, paymentHolderId, paymentHolderName } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (ci !== undefined) updateData.ci = ci;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (profilePhoto !== undefined) updateData.profilePhoto = profilePhoto;
    if (paymentMethodType !== undefined) updateData.paymentMethodType = paymentMethodType;
    if (paymentBank !== undefined) updateData.paymentBank = paymentBank;
    if (paymentAccountNumber !== undefined) updateData.paymentAccountNumber = paymentAccountNumber;
    if (paymentPhone !== undefined) updateData.paymentPhone = paymentPhone;
    if (paymentHolderId !== undefined) updateData.paymentHolderId = paymentHolderId;
    if (paymentHolderName !== undefined) updateData.paymentHolderName = paymentHolderName;

    await employee.update(updateData);

    res.json({ data: employee });
  } catch (err) {
    next(err);
  }
};

// Obtener transacciones del empleado
exports.getTransactions = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    const employee = await Employee.findByPk(employeeId);

    if (!employee) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }

    // Verificar que el empleado pertenece al usuario autenticado
    if (employee.userId && employee.userId !== req.user.id && req.user.employeeId !== employeeId) {
      return res.status(403).json({ error: 'No autorizado para ver transacciones de este empleado' });
    }

    const transactions = await Transaction.findAll({
      where: { employeeId },
      order: [['createdAt', 'DESC']],
    });

    res.json(transactions);
  } catch (err) {
    next(err);
  }
};

// Buscar empresas (para vincular empleado a empresa)
exports.searchCompanies = async (req, res, next) => {
  try {
    const { search } = req.query;

    const where = {
      status: { [Op.in]: ['activo', 'pendiente'] },
    };

    if (search) {
      where[Op.or] = [
        { businessName: { [Op.like]: `%${search}%` } },
        { commercialName: { [Op.like]: `%${search}%` } },
        { rif: { [Op.like]: `%${search}%` } },
      ];
    }

    const companies = await Company.findAll({
      where,
      attributes: ['id', 'businessName', 'commercialName', 'rif', 'phone', 'email'],
      order: [['commercialName', 'ASC']],
      limit: 50,
    });

    res.json({ data: companies });
  } catch (err) {
    next(err);
  }
};
