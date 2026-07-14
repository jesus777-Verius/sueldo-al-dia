const { Department, Employee, AuditLog } = require('../models');

exports.list = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const departments = await Department.findAll({
      where: { companyId },
      include: [{ model: Employee, attributes: ['id', 'name', 'active'] }],
      order: [['name', 'ASC']]
    });

    // Formatear para el frontend - devolver solo los nombres
    const formattedDepartments = departments.map(dept => ({
      id: dept.id,
      name: dept.name,
      color: dept.color,
      employeeCount: dept.Employees?.length || 0,
      activeEmployees: dept.Employees?.filter(emp => emp.active).length || 0
    }));

    res.json(formattedDepartments);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const department = await Department.findByPk(req.params.id, {
      include: [{ model: Employee }],
    });
    if (!department) return res.status(404).json({ error: 'Departamento no encontrado' });
    res.json(department);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const department = await Department.create({ ...req.body, companyId });

    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Departamento creado',
      detail: `Se creó el departamento ${department.name}`,
      type: 'config',
    });

    res.status(201).json(department);
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const department = await Department.findByPk(req.params.id);
    if (!department) return res.status(404).json({ error: 'Departamento no encontrado' });

    await department.update(req.body);
    res.json(department);
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const department = await Department.findByPk(req.params.id);
    if (!department) return res.status(404).json({ error: 'Departamento no encontrado' });

    await department.destroy();
    res.json({ message: 'Departamento eliminado' });
  } catch (err) {
    next(err);
  }
};
