const { GuaranteeFund, FundMovement, AuditLog } = require('../models');

exports.getFund = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    let fund = await GuaranteeFund.findOne({ where: { companyId } });
    if (!fund) {
      fund = await GuaranteeFund.create({ companyId });
    }
    const balance = Number(fund.currentBalance);
    const committed = Number(fund.committedAmount);
    res.json({
      ...fund.toJSON(),
      balance,
      saldo: balance,
      comprometido: committed,
      pendientes: 0,
      minimo: Number(fund.minimumRequired),
      disponible: balance - committed,
    });
  } catch (err) {
    next(err);
  }
};

exports.deposit = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { amount, concept } = req.body;

    let fund = await GuaranteeFund.findOne({ where: { companyId } });
    if (!fund) {
      fund = await GuaranteeFund.create({ companyId });
    }

    const newBalance = Number(fund.currentBalance) + Number(amount);
    await fund.update({ currentBalance: newBalance });

    const movement = await FundMovement.create({
      fundId: fund.id,
      date: new Date().toISOString().split('T')[0],
      type: 'deposit',
      concept: concept || 'Depósito',
      amount,
      resultingBalance: newBalance,
    });

    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Depósito a fondo de garantía',
      detail: `Depósito de $${amount}`,
      type: 'payment',
    });

    res.status(201).json({ fund, movement });
  } catch (err) {
    next(err);
  }
};

exports.getMovements = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const fund = await GuaranteeFund.findOne({ where: { companyId } });
    if (!fund) return res.json([]);

    const movements = await FundMovement.findAll({
      where: { fundId: fund.id },
      order: [['date', 'DESC']],
    });

    const tipoMap = {
      deposit: 'Depósito',
      retention: 'Retención',
      release: 'Liberación',
      adjustment: 'Ajuste',
    };
    const iconMap = {
      deposit: 'add',
      retention: 'remove',
      release: 'undo',
      adjustment: 'tune',
    };
    const colorMap = {
      deposit: '#10b981',
      retention: '#f59e0b',
      release: '#3b82f6',
      adjustment: '#64748b',
    };

    const result = movements.map((m) => ({
      id: m.id,
      date: m.date,
      fecha: m.date,
      tipo: tipoMap[m.type] || m.type,
      type: m.type,
      concepto: m.concept,
      concept: m.concept,
      monto: Number(m.amount),
      amount: Number(m.amount),
      saldo: Number(m.resultingBalance),
      resultingBalance: Number(m.resultingBalance),
      icon: iconMap[m.type] || 'tune',
      color: colorMap[m.type] || '#64748b',
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
};
