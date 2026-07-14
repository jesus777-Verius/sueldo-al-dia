const { Transaction, Employee, Company, AuditLog, GuaranteeFund, FundMovement, Notification, PlatformConfig } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/db');

const today = () => new Date().toISOString().split('T')[0];
const nowTime = () => new Date().toTimeString().split(' ')[0];

async function notifyCompany(companyId, type, title, description, icon) {
  try {
    await Notification.create({
      companyId,
      type,
      icon: icon || 'notifications',
      title,
      description,
      date: today(),
      time: nowTime(),
    });
  } catch (e) {
    console.error('No se pudo crear la notificación:', e.message);
  }
}

// Notificar a empleados
async function notifyEmployee(userId, type, title, message) {
  try {
    await Notification.create({
      userId,
      type: type || 'info',
      title: title || 'Notificación',
      message: message || '',
      read: false,
    });
    console.log(`✅ Notificación enviada al empleado ${userId}: ${title}`);
  } catch (e) {
    console.error('Error al crear notificación para empleado:', e.message);
  }
}

exports.list = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { status, startDate, endDate } = req.query;

    const where = { companyId };
    if (status) where.status = status;
    if (startDate && endDate) {
      where.date = { [Op.between]: [startDate, endDate] };
    }

    const transactions = await Transaction.findAll({
      where,
      include: [{ model: Employee, attributes: ['id', 'name', 'ci', 'daysWorked'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json(transactions);
  } catch (err) {
    next(err);
  }
};

exports.listAll = async (req, res, next) => {
  try {
    const { status } = req.query;
    const where = {};
    if (status) where.status = status;

    const transactions = await Transaction.findAll({
      where,
      include: [
        { model: Employee, attributes: ['id', 'name', 'ci', 'daysWorked'] },
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
        { 
          model: require('../models/User'), 
          as: 'Operator',
          attributes: ['id', 'name', 'email'],
          required: false
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(transactions);
  } catch (err) {
    next(err);
  }
};

exports.getPending = async (req, res, next) => {
  try {
    const transactions = await Transaction.findAll({
      where: { status: 'pending' },
      include: [
        { 
          model: Employee, 
          attributes: ['id', 'name', 'ci', 'phone', 'daysWorked', 'limitPct', 'paymentMethodType', 'paymentBank', 'paymentAccountNumber', 'paymentPhone', 'paymentHolderId', 'paymentHolderName'] 
        },
        { model: Company, attributes: ['id', 'businessName', 'commercialName'] },
      ],
      order: [['createdAt', 'ASC']],
    });

    const result = transactions.map((t) => {
      const emp = t.Employee || {};
      const comp = t.Company || {};
      
      // Determinar si el empleado tiene datos de pago completos
      const hasPaymentMethod = !!emp.paymentMethodType;
      let paymentDataComplete = false;
      
      if (hasPaymentMethod) {
        if (emp.paymentMethodType === 'PagoMovil') {
          paymentDataComplete = !!(emp.paymentBank && emp.paymentPhone && emp.paymentHolderId);
        } else if (emp.paymentMethodType === 'Transferencia') {
          paymentDataComplete = !!(emp.paymentBank && emp.paymentAccountNumber && emp.paymentHolderId);
        } else if (emp.paymentMethodType === 'Zelle') {
          paymentDataComplete = !!(emp.paymentPhone || emp.paymentAccountNumber);
        }
      }
      
      return {
        id: t.id,
        amountRequested: Number(t.amountRequested),
        commission: Number(t.commission),
        amountSent: Number(t.amountSent),
        method: t.method,
        status: t.status,
        Employee: {
          name: emp.name,
          ci: emp.ci,
          phone: emp.phone,
          daysWorked: emp.daysWorked,
          limitPct: emp.limitPct,
          paymentMethodType: emp.paymentMethodType,
          paymentBank: emp.paymentBank,
          paymentAccountNumber: emp.paymentAccountNumber,
          paymentPhone: emp.paymentPhone,
          paymentHolderId: emp.paymentHolderId,
          paymentHolderName: emp.paymentHolderName,
          hasPaymentMethod,
          paymentDataComplete,
        },
        Company: {
          businessName: comp.businessName,
          commercialName: comp.commercialName,
        },
        employee: { name: emp.name, ci: emp.ci, phone: emp.phone },
        company: { name: comp.commercialName || comp.businessName },
        amount: Number(t.amountRequested),
        monto: Number(t.amountRequested),
        daysWorked: emp.daysWorked,
        limit: emp.limitPct,
        hasPaymentMethod,
        paymentDataComplete,
      };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { employeeId, amountRequested, method } = req.body;
    const employee = await Employee.findByPk(employeeId);
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });
    if (employee.active === false) {
      return res.status(400).json({ error: 'El empleado está inactivo' });
    }

    const amount = Number(amountRequested);
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Monto inválido' });
    }

    // Límites de la plataforma
    const config = await PlatformConfig.findOne();
    const commissionFlat = config ? Number(config.commissionFlat) : 1.50;
    if (config) {
      if (amount < Number(config.minTransactionAmount)) {
        return res.status(400).json({ error: `El monto mínimo por transacción es $${Number(config.minTransactionAmount).toFixed(2)}` });
      }
      if (amount > Number(config.maxTransactionAmount)) {
        return res.status(400).json({ error: `El monto máximo por transacción es $${Number(config.maxTransactionAmount).toFixed(2)}` });
      }
    }

    // Saldo devengado disponible del empleado
    const daily = employee.salary / 2 / 15;
    const accrued = daily * employee.daysWorked;
    const maxAvailable = Number((accrued * (employee.limitPct / 100)).toFixed(2));
    if (amount > maxAvailable) {
      return res.status(400).json({ error: `El monto excede el disponible del empleado ($${maxAvailable.toFixed(2)})` });
    }

    // Bloquear solicitudes duplicadas
    const pendingCount = await Transaction.count({
      where: { employeeId, status: 'pending' },
    });
    if (pendingCount > 0) {
      return res.status(400).json({ error: 'El empleado ya tiene una solicitud pendiente' });
    }

    // Fondo de garantía de la empresa debe cubrir el adelanto
    const fund = await GuaranteeFund.findOne({ where: { companyId: employee.companyId } });
    if (fund) {
      const fundAvailable = Number(fund.currentBalance) - Number(fund.committedAmount);
      if (amount - commissionFlat > fundAvailable) {
        return res.status(400).json({ error: 'El fondo de garantía de la empresa no cubre este adelanto' });
      }
    }

    const transaction = await Transaction.create({
      companyId: employee.companyId,
      employeeId,
      amountRequested: amount,
      commission: commissionFlat,
      amountSent: Number((amount - commissionFlat).toFixed(2)),
      method: method || 'PagoMovil',
      reference: 'REF-' + Date.now().toString().slice(-8),
      date: today(),
      time: nowTime(),
      status: 'pending',
    });

    await AuditLog.create({
      companyId: employee.companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Solicitud de adelanto',
      detail: `Solicitud de $${amountRequested} para ${employee.name}`,
      type: 'payment',
    });

    // Notificar a la empresa sobre la nueva solicitud
    await notifyCompany(
      employee.companyId,
      'Pago',
      'Nueva solicitud de adelanto',
      `${employee.name} solicitó $${amount.toFixed(2)}. Pendiente de revisión.`,
      'pending_actions'
    );

    // Notificar al empleado que su solicitud fue recibida
    const User = require('../models/User');
    const employeeUser = await User.findOne({ where: { employeeId } });
    if (employeeUser) {
      await notifyEmployee(
        employeeUser.id,
        'info',
        '📝 Solicitud recibida',
        `Tu solicitud de adelanto por $${amount.toFixed(2)} ha sido enviada y está en revisión. Te notificaremos cuando sea aprobada.`
      );
    }

    res.status(201).json(transaction);
  } catch (err) {
    next(err);
  }
};

exports.pay = async (req, res, next) => {
  try {
    const transaction = await Transaction.findByPk(req.params.id, {
      include: [{ model: Employee, attributes: ['id', 'name', 'paymentMethodType', 'paymentBank', 'paymentAccountNumber', 'paymentPhone', 'paymentHolderId', 'paymentHolderName'] }],
    });
    if (!transaction) return res.status(404).json({ error: 'Transacción no encontrada' });
    if (transaction.status !== 'pending') {
      return res.status(400).json({ error: 'La transacción ya fue procesada' });
    }

    // Validar que el empleado tenga método de pago configurado
    const employee = transaction.Employee;
    if (!employee) {
      return res.status(400).json({ error: 'Empleado no encontrado' });
    }

    if (!employee.paymentMethodType) {
      return res.status(400).json({ 
        error: 'El empleado no tiene configurado un método de pago',
        errorType: 'NO_PAYMENT_METHOD'
      });
    }

    // Validar campos según el tipo de método de pago
    if (employee.paymentMethodType === 'PagoMovil') {
      if (!employee.paymentBank || !employee.paymentPhone || !employee.paymentHolderId) {
        return res.status(400).json({ 
          error: 'Faltan datos de PagoMóvil: banco, teléfono y cédula son requeridos',
          errorType: 'INCOMPLETE_PAYMENT_DATA'
        });
      }
    } else if (employee.paymentMethodType === 'Transferencia') {
      if (!employee.paymentBank || !employee.paymentAccountNumber || !employee.paymentHolderId) {
        return res.status(400).json({ 
          error: 'Faltan datos de transferencia: banco, número de cuenta y cédula son requeridos',
          errorType: 'INCOMPLETE_PAYMENT_DATA'
        });
      }
    } else if (employee.paymentMethodType === 'Zelle') {
      if (!employee.paymentPhone && !employee.paymentAccountNumber) {
        return res.status(400).json({ 
          error: 'Faltan datos de Zelle: teléfono o email son requeridos',
          errorType: 'INCOMPLETE_PAYMENT_DATA'
        });
      }
    }

    // Validar que el fondo de garantía cubre el pago
    const fund = await GuaranteeFund.findOne({
      where: { companyId: transaction.companyId },
    });
    if (fund) {
      const fundAvailable = Number(fund.currentBalance) - Number(fund.committedAmount);
      if (Number(transaction.amountSent) > fundAvailable) {
        return res.status(400).json({ error: 'Fondo de garantía insuficiente para procesar el pago' });
      }
    }

    await transaction.update({
      status: 'paid',
      operatorId: req.user.id,
    });

    if (fund) {
      const newCommitted = Number(fund.committedAmount) + Number(transaction.amountSent);
      await fund.update({ committedAmount: newCommitted });

      await FundMovement.create({
        fundId: fund.id,
        date: today(),
        type: 'retention',
        concept: `Adelanto pagado a ${transaction.Employee?.name || 'empleado'} (${transaction.reference || transaction.id.slice(0, 8)})`,
        amount: -Number(transaction.amountSent),
        resultingBalance: Number(fund.currentBalance) - newCommitted,
      });
    }

    await AuditLog.create({
      companyId: transaction.companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Adelanto aprobado',
      detail: `Pago de $${Number(transaction.amountSent).toFixed(2)} a ${transaction.Employee?.name || 'empleado'}`,
      type: 'payment',
    });

    await notifyCompany(
      transaction.companyId,
      'pago',
      'Adelanto pagado',
      `Se pagó $${Number(transaction.amountSent).toFixed(2)} a ${transaction.Employee?.name || 'un empleado'} vía ${transaction.method}.`,
      'payments'
    );

    // Notificar al empleado que su adelanto fue aprobado
    const User = require('../models/User');
    const employeeUser = await User.findOne({ where: { employeeId: transaction.employeeId } });
    if (employeeUser) {
      await notifyEmployee(
        employeeUser.id,
        'success',
        '✅ Adelanto aprobado',
        `Tu solicitud de $${Number(transaction.amountRequested).toFixed(2)} ha sido aprobada. Recibirás $${Number(transaction.amountSent).toFixed(2)} vía ${transaction.method}.`
      );
    }

    res.json(transaction);
  } catch (err) {
    next(err);
  }
};

exports.reject = async (req, res, next) => {
  try {
    const { rejectionReason } = req.body;
    
    // Validar que se proporcione un motivo de rechazo
    if (!rejectionReason || rejectionReason.trim().length === 0) {
      return res.status(400).json({ error: 'Debe proporcionar un motivo de rechazo' });
    }
    
    if (rejectionReason.trim().length < 10) {
      return res.status(400).json({ error: 'El motivo de rechazo debe tener al menos 10 caracteres' });
    }

    const transaction = await Transaction.findByPk(req.params.id, {
      include: [{ model: Employee, attributes: ['id', 'name'] }],
    });
    if (!transaction) return res.status(404).json({ error: 'Transacción no encontrada' });
    if (transaction.status !== 'pending') {
      return res.status(400).json({ error: 'La transacción ya fue procesada' });
    }

    await transaction.update({
      status: 'rejected',
      operatorId: req.user.id,
      rejectionReason: rejectionReason.trim(),
    });

    await AuditLog.create({
      companyId: transaction.companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Adelanto rechazado',
      detail: `Solicitud de $${Number(transaction.amountRequested).toFixed(2)} de ${transaction.Employee?.name || 'empleado'} fue rechazada. Motivo: ${rejectionReason.trim()}`,
      type: 'payment',
    });

    await notifyCompany(
      transaction.companyId,
      'alerta',
      'Adelanto rechazado',
      `La solicitud de $${Number(transaction.amountRequested).toFixed(2)} de ${transaction.Employee?.name || 'un empleado'} fue rechazada por el operador.`,
      'cancel'
    );

    // Notificar al empleado que su solicitud fue rechazada
    const User = require('../models/User');
    const employeeUser = await User.findOne({ where: { employeeId: transaction.employeeId } });
    if (employeeUser) {
      await notifyEmployee(
        employeeUser.id,
        'error',
        '❌ Solicitud rechazada',
        `Tu solicitud de $${Number(transaction.amountRequested).toFixed(2)} fue rechazada. Motivo: ${rejectionReason.trim()}`
      );
    }

    res.json(transaction);
  } catch (err) {
    next(err);
  }
};

exports.getSummary = async (req, res, next) => {
  try {
    const { companyId } = req.params;

    const stats = await Transaction.findAll({
      where: { companyId },
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'total'],
      ],
      group: ['status'],
    });

    res.json(stats);
  } catch (err) {
    next(err);
  }
};

exports.getStatistics = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.date = { [Op.between]: [startDate, endDate] };
    }

    const stats = await Transaction.findAll({
      where: { ...dateFilter },
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        [sequelize.fn('SUM', sequelize.col('amount_sent')), 'total'],
        [sequelize.fn('SUM', sequelize.col('commission')), 'totalCommission'],
      ],
      group: ['status'],
    });

    const total = await Transaction.count({ where: { ...dateFilter } });

    const today = new Date().toISOString().split('T')[0];

    const pendingCount = await Transaction.count({ where: { status: 'pending' } });

    const processedTodayRows = await Transaction.findAll({
      where: { status: { [Op.in]: ['paid', 'rejected'] }, date: today },
    });
    const processedToday = processedTodayRows.length;
    const totalAmountToday = processedTodayRows
      .filter((t) => t.status === 'paid')
      .reduce((s, t) => s + Number(t.amountSent || 0), 0);

    const statusMap = { paid: 'Pagado', rejected: 'Rechazado' };

    const recent = await Transaction.findAll({
      include: [
        { model: Employee, attributes: ['name'] },
        { model: Company, attributes: ['businessName'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    const recentTransactions = recent.map((t) => {
      let time = t.time;
      if (!time && t.createdAt) {
        const d = new Date(t.createdAt);
        time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
      return {
        id: t.id,
        time: time || '',
        employee: (t.Employee && t.Employee.name) || '—',
        company: (t.Company && t.Company.businessName) || '—',
        amount: Number(t.amountSent),
        method: t.method,
        status: statusMap[t.status] || 'Pendiente',
      };
    });

    res.json({
      pendingCount,
      processedToday,
      totalAmountToday,
      activeIncidents: 0,
      recentTransactions,
      stats,
      total,
    });
  } catch (err) {
    next(err);
  }
};
