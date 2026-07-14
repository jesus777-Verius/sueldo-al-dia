const { AuditLog, User } = require('../models');
const { Op } = require('sequelize');

// La asociación AuditLog -> User no está declarada en models/index.js.
// Se registra aquí (una sola vez al cargar el módulo) para poder incluir
// el nombre del usuario por userId sin modificar el modelo.
if (!AuditLog.associations || !AuditLog.associations.User) {
  AuditLog.belongsTo(User, { foreignKey: 'userId' });
}

const buildDateFilter = (where, { days, startDate, endDate }) => {
  if (days) {
    const n = parseInt(days, 10);
    if (!Number.isNaN(n)) {
      const from = new Date(Date.now() - n * 24 * 60 * 60 * 1000);
      where.timestamp = { [Op.gte]: from };
      return;
    }
  }
  if (startDate && endDate) {
    where.timestamp = { [Op.between]: [new Date(startDate), new Date(endDate)] };
  }
};

const formatLog = (log) => {
  const j = typeof log.toJSON === 'function' ? log.toJSON() : log;
  let date = '';
  let time = '';
  if (j.timestamp) {
    const d = new Date(j.timestamp);
    if (!Number.isNaN(d.getTime())) {
      date = d.toISOString().slice(0, 10);
      time = d.toISOString().slice(11, 16);
    }
  }
  const userName = (j.User && j.User.name) || j.userRole || '—';
  return {
    id: j.id,
    date,
    time,
    user: userName,
    role: j.userRole,
    action: j.action,
    detail: j.detail,
    type: j.type,
    ip: j.ip || '—',
    device: j.device,
    oldVal: j.oldVal,
    newVal: j.newVal,
  };
};

exports.listByCompany = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { type, days, startDate, endDate } = req.query;

    const where = { companyId };
    if (type) where.type = type;
    buildDateFilter(where, { days, startDate, endDate });

    const logs = await AuditLog.findAll({
      where,
      include: [{ model: User, attributes: ['id', 'name', 'email', 'role'] }],
      order: [['timestamp', 'DESC']],
      limit: 100,
    });
    res.json(logs.map(formatLog));
  } catch (err) {
    next(err);
  }
};

exports.listGlobal = async (req, res, next) => {
  try {
    const { type, days, startDate, endDate } = req.query;

    const where = {};
    if (type) where.type = type;
    buildDateFilter(where, { days, startDate, endDate });

    const logs = await AuditLog.findAll({
      where,
      include: [{ model: User, attributes: ['id', 'name', 'email', 'role'] }],
      order: [['timestamp', 'DESC']],
      limit: 200,
    });
    res.json(logs.map(formatLog));
  } catch (err) {
    next(err);
  }
};
