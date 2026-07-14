const { Employee, Department, Transaction, AuditLog, Company } = require('../models');
const { Op } = require('sequelize');

exports.list = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { active } = req.query;

    const where = { companyId };
    if (active !== undefined) where.active = active === 'true';

    const employees = await Employee.findAll({
      where,
      include: [{ 
        model: Department, 
        attributes: ['id', 'name', 'color'],
        required: false
      }],
      order: [['name', 'ASC']]
    });

    // Formatear datos para el frontend
    const formattedEmployees = employees.map(emp => ({
      id: emp.id,
      name: emp.name,
      ci: emp.ci,
      email: emp.email,
      phone: emp.phone,
      salary: Number(emp.salary || 0),
      days: emp.daysWorked || 0,
      dept: emp.Department?.name || 'Sin departamento',
      deptId: emp.deptId,
      active: emp.active,
      hireDate: emp.hireDate || emp.createdAt.toISOString().split('T')[0],
      limit: emp.limitPct || 40
    }));

    res.json(formattedEmployees);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const employee = await Employee.findByPk(req.params.id, {
      include: [
        { model: Department, attributes: ['id', 'name', 'color'] },
        { model: Transaction },
      ],
    });
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });
    res.json(employee);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const employee = await Employee.create({ ...req.body, companyId });

    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Empleado creado',
      detail: `Se creó el empleado ${employee.name}`,
      type: 'employee',
    });

    res.status(201).json(employee);
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    await employee.update(req.body);

    await AuditLog.create({
      companyId: employee.companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Empleado actualizado',
      detail: `Se actualizó el empleado ${employee.name}`,
      type: 'employee',
    });

    res.json(employee);
  } catch (err) {
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const employee = await Employee.findByPk(req.params.id);
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    const { active } = req.body;
    await employee.update({ active });

    res.json(employee);
  } catch (err) {
    next(err);
  }
};

exports.bulkCreate = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { employees } = req.body;

    if (!Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({ error: 'Se requiere un array de empleados' });
    }

    const created = await Employee.bulkCreate(
      employees.map((e) => ({ ...e, companyId }))
    );

    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Carga masiva de empleados',
      detail: `Se cargaron ${created.length} empleados`,
      type: 'employee',
    });

    res.status(201).json({ count: created.length, employees: created });
  } catch (err) {
    next(err);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const transactions = await Transaction.findAll({
      where: { employeeId: id },
      order: [['createdAt', 'DESC']],
    });
    res.json(transactions);
  } catch (err) {
    next(err);
  }
};

exports.calculateAvailable = async (req, res, next) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findByPk(id);
    if (!employee) return res.status(404).json({ error: 'Empleado no encontrado' });

    const { salary, daysWorked, limitPct } = employee;
    const daily = salary / 2 / 15;
    const accrued = daily * daysWorked;
    const available = accrued * (limitPct / 100);

    res.json({
      salary: Number(salary),
      dailyRate: Number(daily),
      accrued: Number(accrued),
      limitPct: Number(limitPct),
      available: Number(available.toFixed(2)),
    });
  } catch (err) {
    next(err);
  }
};
