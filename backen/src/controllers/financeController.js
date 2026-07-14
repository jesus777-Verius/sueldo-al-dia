const { Transaction, DeductionReport, Employee, Company, GuaranteeFund, FundMovement, Notification, AuditLog } = require('../models');
const { Op } = require('sequelize');

// Rango de la quincena actual [inicio, fin]
function currentFortnight() {
  const now = new Date();
  const isFirstHalf = now.getDate() <= 15;
  return {
    start: new Date(now.getFullYear(), now.getMonth(), isFirstHalf ? 1 : 16),
    end: new Date(now.getFullYear(), now.getMonth(), isFirstHalf ? 15 : 31),
  };
}

const toDateStr = (d) => d.toISOString().split('T')[0];

exports.getAccountStatement = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { startDate, endDate } = req.query;

    // Obtener fecha actual y rango de la quincena
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const isFirstHalf = now.getDate() <= 15;
    
    const quincenal = {
      start: new Date(currentYear, currentMonth, isFirstHalf ? 1 : 16),
      end: new Date(currentYear, currentMonth, isFirstHalf ? 15 : 31)
    };

    const dateFilter = { 
      companyId: companyId, 
      status: { [Op.in]: ['paid', 'pending'] }
    };
    
    if (startDate && endDate) {
      dateFilter.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    } else {
      // Por defecto mostrar la quincena actual
      dateFilter.createdAt = { [Op.between]: [quincenal.start, quincenal.end] };
    }

    const transactions = await Transaction.findAll({
      where: dateFilter,
      include: [{ 
        model: Employee, 
        attributes: ['name', 'ci'] 
      }],
      order: [['createdAt', 'DESC']],
    });

    const company = await Company.findByPk(companyId, {
      include: [{ model: GuaranteeFund }]
    });
    const guaranteeFund = company?.GuaranteeFund?.currentBalance || 0;

    const totalAdvances = transactions.reduce((sum, t) => sum + Number(t.amountSent || 0), 0);
    const totalCommissions = transactions.reduce((sum, t) => sum + Number(t.commission || 0), 0);
    const totalRequested = transactions.reduce((sum, t) => sum + Number(t.amountRequested || 0), 0);

    // Cálculos para el estado de cuenta
    const saldoInicial = Number(guaranteeFund || 0);
    const adelantosRealizados = totalAdvances;
    const comisiones = totalCommissions;
    const saldoDisponible = saldoInicial - adelantosRealizados - comisiones;
    const saldoUtilizadoPct = saldoInicial > 0 ? ((adelantosRealizados + comisiones) / saldoInicial) * 100 : 0;

    // Información del período
    const diasRestantes = Math.ceil((quincenal.end - now) / (1000 * 60 * 60 * 24));
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const fechaCorte = `${quincenal.end.getDate()} de ${months[quincenal.end.getMonth()]}, ${quincenal.end.getFullYear()}`;
    const dateRange = `${quincenal.start.getDate().toString().padStart(2, '0')}-${quincenal.end.getDate().toString().padStart(2, '0')} ${months[currentMonth].substring(0, 3)} ${currentYear}`;

    res.json({
      transactions: transactions.map(t => ({
        id: t.id,
        date: t.createdAt.toISOString().split('T')[0],
        employeeName: t.Employee?.name || 'N/A',
        employeeCi: t.Employee?.ci || 'N/A',
        amountRequested: Number(t.amountRequested),
        commission: Number(t.commission),
        amountSent: Number(t.amountSent),
        method: t.method,
        status: t.status
      })),
      summary: {
        adelantosActuales: totalAdvances,
        comisionesGeneradas: totalCommissions,
        comisionPorTransaccion: 1.50,
        quincenaAnterior: totalAdvances * 0.85, // Estimación
        crecimientoAdelantos: 12,
        decrementoQuincenaAnterior: 10.7,
        depositoGarantia: saldoInicial,
        crecimientoGarantia: 5
      },
      statement: {
        saldoInicial,
        adelantosRealizados,
        comisiones,
        saldoDisponible,
        saldoUtilizadoPct: Math.min(saldoUtilizadoPct, 100)
      },
      period: {
        dateRange,
        diasRestantes: Math.max(diasRestantes, 0),
        fechaCorte,
        month: `${months[currentMonth]} ${currentYear}`
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.getDeductions = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    
    // Obtener transacciones pagadas de la quincena actual
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const isFirstHalf = now.getDate() <= 15;
    
    const quincenal = {
      start: new Date(currentYear, currentMonth, isFirstHalf ? 1 : 16),
      end: new Date(currentYear, currentMonth, isFirstHalf ? 15 : 31)
    };

    const transactions = await Transaction.findAll({
      where: {
        companyId: companyId,
        status: 'paid',
        createdAt: { [Op.between]: [quincenal.start, quincenal.end] }
      },
      include: [{
        model: Employee,
        attributes: ['name', 'ci']
      }]
    });

    // Agrupar por empleado
    const employeeDeductions = {};
    transactions.forEach(t => {
      const key = t.Employee?.ci || t.employeeId;
      if (!employeeDeductions[key]) {
        employeeDeductions[key] = {
          name: t.Employee?.name || 'N/A',
          ci: t.Employee?.ci || 'N/A',
          adelanto: 0,
          comision: 0
        };
      }
      employeeDeductions[key].adelanto += Number(t.amountSent || 0);
      employeeDeductions[key].comision += Number(t.commission || 0);
    });

    const deductions = Object.values(employeeDeductions);
    const totales = {
      adelantos: deductions.reduce((sum, d) => sum + d.adelanto, 0),
      comisiones: deductions.reduce((sum, d) => sum + d.comision, 0),
      totalDescontar: deductions.reduce((sum, d) => sum + d.adelanto + d.comision, 0)
    };

    // Obtener reportes anteriores
    const reports = await DeductionReport.findAll({
      where: { companyId: companyId },
      order: [['periodStart', 'DESC']],
      limit: 5
    });

    res.json({
      deductions,
      totales,
      reports
    });
  } catch (err) {
    next(err);
  }
};

exports.getTransactions = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { status, startDate, endDate } = req.query;

    const where = { companyId: companyId };
    if (status) where.status = status;
    if (startDate && endDate) {
      where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    const transactions = await Transaction.findAll({
      where,
      include: [{
        model: Employee,
        attributes: ['name', 'ci']
      }],
      order: [['createdAt', 'DESC']],
      limit: 50,
    });

    // Formatear datos para el frontend
    const formattedTransactions = transactions.map(t => ({
      id: t.id,
      date: t.createdAt.toISOString().split('T')[0],
      time: t.createdAt.toTimeString().split(' ')[0],
      name: t.Employee?.name || 'N/A',
      ci: t.Employee?.ci || 'N/A',
      monto: Number(t.amountRequested || 0),
      comision: Number(t.commission || 0),
      enviado: Number(t.amountSent || 0),
      metodo: t.method || 'PagoMóvil',
      estado: t.status === 'paid' ? 'Pagado' : t.status === 'pending' ? 'Pendiente' : 'Rechazado'
    }));

    res.json(formattedTransactions);
  } catch (err) {
    next(err);
  }
};

exports.generateReport = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    let { periodStart, periodEnd } = req.body;

    // Si no envían fechas, usar la quincena actual
    if (!periodStart || !periodEnd) {
      const q = currentFortnight();
      periodStart = toDateStr(q.start);
      periodEnd = toDateStr(q.end);
    }

    const transactions = await Transaction.findAll({
      where: {
        companyId,
        date: { [Op.between]: [periodStart, periodEnd] },
        status: { [Op.in]: ['paid', 'completed'] },
      },
      include: [{ model: Employee, attributes: ['name', 'ci'] }],
    });

    const report = await DeductionReport.create({
      companyId,
      periodStart,
      periodEnd,
      totalAdvances: transactions.reduce((s, t) => s + Number(t.amountSent || 0), 0),
      totalCommissions: transactions.reduce((s, t) => s + Number(t.commission || 0), 0),
      details: JSON.stringify(transactions.map(t => ({
        id: t.id,
        employeeName: t.Employee?.name,
        employeeCi: t.Employee?.ci,
        date: t.date,
        amountSent: Number(t.amountSent || 0),
        commission: Number(t.commission || 0),
        method: t.method,
      }))),
    });

    res.status(201).json(report);
  } catch (err) {
    next(err);
  }
};

// Cierre de quincena: consolida deducciones y libera el fondo comprometido
exports.closeFortnight = async (req, res, next) => {
  try {
    const { companyId } = req.params;

    const paidTransactions = await Transaction.findAll({
      where: { companyId, status: 'paid' },
      include: [{ model: Employee, attributes: ['name', 'ci'] }],
    });

    if (paidTransactions.length === 0) {
      return res.status(400).json({ error: 'No hay adelantos pagados pendientes de conciliar' });
    }

    const totalAdvances = paidTransactions.reduce((s, t) => s + Number(t.amountSent || 0), 0);
    const totalCommissions = paidTransactions.reduce((s, t) => s + Number(t.commission || 0), 0);

    // 1. Generar el reporte de deducciones del período
    const q = currentFortnight();
    const report = await DeductionReport.create({
      companyId,
      periodStart: toDateStr(q.start),
      periodEnd: toDateStr(q.end),
      totalAdvances,
      totalCommissions,
      details: JSON.stringify(paidTransactions.map(t => ({
        id: t.id,
        employeeName: t.Employee?.name,
        employeeCi: t.Employee?.ci,
        date: t.date,
        amountSent: Number(t.amountSent || 0),
        commission: Number(t.commission || 0),
        method: t.method,
      }))),
    });

    // 2. Marcar transacciones como completadas (deducidas de la nómina)
    await Transaction.update(
      { status: 'completed' },
      { where: { companyId, status: 'paid' } }
    );

    // 3. Liberar el monto comprometido del fondo de garantía
    const fund = await GuaranteeFund.findOne({ where: { companyId } });
    let released = 0;
    if (fund) {
      released = Math.min(Number(fund.committedAmount), totalAdvances);
      const newCommitted = Number(fund.committedAmount) - released;
      await fund.update({ committedAmount: newCommitted });

      await FundMovement.create({
        fundId: fund.id,
        date: toDateStr(new Date()),
        type: 'release',
        concept: `Cierre de quincena: liberación de fondo comprometido (${paidTransactions.length} adelantos conciliados)`,
        amount: released,
        resultingBalance: Number(fund.currentBalance) - newCommitted,
      });
    }

    // 4. Auditoría y notificación
    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Cierre de quincena',
      detail: `Conciliados ${paidTransactions.length} adelantos por $${totalAdvances.toFixed(2)} (+$${totalCommissions.toFixed(2)} en comisiones)`,
      type: 'payment',
    });

    await Notification.create({
      companyId,
      type: 'recordatorio',
      icon: 'task_alt',
      title: 'Cierre de quincena completado',
      description: `Se conciliaron ${paidTransactions.length} adelantos por $${totalAdvances.toFixed(2)}. Descuenta $${(totalAdvances + totalCommissions).toFixed(2)} de la nómina final.`,
      date: toDateStr(new Date()),
      time: new Date().toTimeString().split(' ')[0],
    });

    res.json({
      message: 'Cierre de quincena completado',
      report,
      reconciled: paidTransactions.length,
      totalAdvances,
      totalCommissions,
      totalToDeduct: totalAdvances + totalCommissions,
      fundReleased: released,
    });
  } catch (err) {
    next(err);
  }
};
