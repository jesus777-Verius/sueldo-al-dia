const { Transaction, Employee, Department, DeductionReport } = require('../models');
const { Op } = require('sequelize');
const sequelize = require('../config/db');

exports.getReports = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const reports = await DeductionReport.findAll({
      where: { companyId },
      order: [['createdAt', 'DESC']],
    });
    res.json(reports);
  } catch (err) {
    next(err);
  }
};

exports.getAnalytics = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { period } = req.query;

    const dateFilter = { companyId, status: { [Op.ne]: 'rejected' } };
    if (period === 'month') {
      const now = new Date();
      dateFilter.date = {
        [Op.gte]: new Date(now.getFullYear(), now.getMonth(), 1),
      };
    }

    const transactions = await Transaction.findAll({
      where: dateFilter,
      include: [
        {
          model: Employee,
          attributes: ['id', 'name', 'deptId'],
          include: [{ model: Department, attributes: ['id', 'name', 'color'] }],
        },
      ],
    });

    const totalAmount = transactions.reduce((s, t) => s + Number(t.amountSent || 0), 0);
    const totalCommission = transactions.reduce((s, t) => s + Number(t.commission || 0), 0);

    const byStatus = {};
    transactions.forEach((t) => {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
    });

    // monthData: suma amountSent por mes del año actual
    const currentYear = new Date().getFullYear();
    const monthData = Array(12).fill(0);
    transactions.forEach((t) => {
      const d = t.date ? new Date(t.date) : (t.createdAt ? new Date(t.createdAt) : null);
      if (d && d.getFullYear() === currentYear) {
        monthData[d.getMonth()] += Number(t.amountSent || 0);
      }
    });

    // deptData: agrupado por departamento del empleado
    const deptGroups = {};
    transactions.forEach((t) => {
      const dept = t.Employee && t.Employee.Department;
      const key = dept ? dept.name : 'Sin departamento';
      const color = dept && dept.color ? dept.color : '#3b82f6';
      if (!deptGroups[key]) deptGroups[key] = { name: key, amount: 0, color };
      deptGroups[key].amount += Number(t.amountSent || 0);
    });
    const deptData = Object.values(deptGroups).map((g) => ({
      name: g.name,
      pct: totalAmount > 0 ? Number(((g.amount / totalAmount) * 100).toFixed(2)) : 0,
      amount: Number(g.amount.toFixed(2)),
      color: g.color,
    }));

    // adoptionRate: empleados con tx / total empleados * 100
    const employeesWithTx = new Set(transactions.map((t) => t.employeeId)).size;
    const totalEmployees = await Employee.count({ where: { companyId } });
    const adoptionRate = totalEmployees > 0
      ? Number(((employeesWithTx / totalEmployees) * 100).toFixed(2))
      : 0;

    const kpi = {
      totalVolume: Number(totalAmount.toFixed(2)),
      avgMonthly: Number((totalAmount / 12).toFixed(2)),
      commissions: Number(totalCommission.toFixed(2)),
      adoptionRate,
    };

    res.json({
      total: transactions.length,
      totalAmount: totalAmount.toFixed(2),
      totalCommission: totalCommission.toFixed(2),
      byStatus,
      transactions,
      monthData: monthData.map((n) => Number(n.toFixed(2))),
      deptData,
      kpi,
    });
  } catch (err) {
    next(err);
  }
};

exports.generateReport = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    let { periodStart, periodEnd } = req.body;

    // Por defecto: mes actual (primer día a hoy)
    const now = new Date();
    if (!periodStart) {
      periodStart = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .split('T')[0];
    }
    if (!periodEnd) {
      periodEnd = now.toISOString().split('T')[0];
    }

    const transactions = await Transaction.findAll({
      where: {
        companyId,
        date: { [Op.between]: [periodStart, periodEnd] },
        status: 'paid',
      },
    });

    const report = await DeductionReport.create({
      companyId,
      periodStart,
      periodEnd,
      totalAdvances: transactions.reduce((s, t) => s + Number(t.amountSent || 0), 0),
      totalCommissions: transactions.reduce((s, t) => s + Number(t.commission || 0), 0),
      details: JSON.stringify(transactions),
    });

    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
    ];
    const refDate = new Date(periodStart);
    const name = `Reporte ${meses[refDate.getMonth()]} ${refDate.getFullYear()}`;

    res.status(201).json({
      ...report.toJSON(),
      name,
      type: 'PDF',
      period: `${periodStart} - ${periodEnd}`,
    });
  } catch (err) {
    next(err);
  }
};
