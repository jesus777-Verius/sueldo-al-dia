const { PaymentMethod, AuditLog } = require('../models');

exports.list = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const methods = await PaymentMethod.findAll({ where: { companyId } });
    res.json(methods);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const method = await PaymentMethod.create({ ...req.body, companyId });

    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Método de pago agregado',
      detail: `Se agregó ${method.type}`,
      type: 'payment',
    });

    res.status(201).json(method);
  } catch (err) {
    next(err);
  }
};

exports.verify = async (req, res, next) => {
  try {
    const method = await PaymentMethod.findByPk(req.params.id);
    if (!method) return res.status(404).json({ error: 'Método de pago no encontrado' });

    await method.update({ status: 'verified' });

    await AuditLog.create({
      companyId: method.companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Método de pago verificado',
      type: 'payment',
    });

    res.json(method);
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const method = await PaymentMethod.findByPk(req.params.id);
    if (!method) return res.status(404).json({ error: 'Método de pago no encontrado' });

    await method.destroy();
    res.json({ message: 'Método de pago eliminado' });
  } catch (err) {
    next(err);
  }
};
