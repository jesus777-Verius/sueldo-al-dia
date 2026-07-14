const { User, AuditLog } = require('../models');
const bcrypt = require('bcryptjs');

exports.list = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const users = await User.findAll({
      where: { companyId },
      attributes: { exclude: ['password'] },
    });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

exports.invite = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { name, email, role } = req.body;

    const tempPassword = Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'empresa_viewer',
      companyId,
    });

    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Usuario invitado',
      detail: `Se invitó a ${email} como ${role}`,
      type: 'config',
    });

    const userData = user.toJSON();
    delete userData.password;

    res.status(201).json({ ...userData, tempPassword });
  } catch (err) {
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    await user.update({ status });
    const userData = user.toJSON();
    delete userData.password;

    res.json(userData);
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, role } = req.body;

    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    await user.update({ name, role });
    const userData = user.toJSON();
    delete userData.password;

    res.json(userData);
  } catch (err) {
    next(err);
  }
};
