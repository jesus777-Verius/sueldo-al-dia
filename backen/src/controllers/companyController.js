const { Company, User, Employee, Transaction, GuaranteeFund, AuditLog } = require('../models');
const { fn, col } = require('sequelize');

exports.list = async (req, res, next) => {
  try {
    const companies = await Company.findAll();

    const result = await Promise.all(
      companies.map(async (c) => {
        const employees = await Employee.count({ where: { companyId: c.id } });

        const paidAgg = await Transaction.findOne({
          where: { companyId: c.id, status: 'paid' },
          attributes: [
            [fn('SUM', col('amount_sent')), 'adelantos'],
            [fn('SUM', col('commission')), 'comisiones'],
          ],
          raw: true,
        });

        return {
          id: c.id,
          name: c.commercialName || c.businessName,
          businessName: c.businessName,
          commercialName: c.commercialName,
          rif: c.rif,
          status: c.status,
          email: c.email,
          phone: c.phone,
          employees,
          adelantos: Number(paidAgg && paidAgg.adelantos) || 0,
          comisiones: Number(paidAgg && paidAgg.comisiones) || 0,
        };
      })
    );

    res.json(result);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const company = await Company.findByPk(req.params.id, {
      include: [{ model: User, attributes: ['id', 'name', 'email', 'role', 'status'] }],
    });
    if (!company) return res.status(404).json({ error: 'Empresa no encontrada' });
    res.json(company);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const company = await Company.create(req.body);

    await AuditLog.create({
      companyId: company.id,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Empresa creada',
      detail: `Se creó la empresa ${company.businessName}`,
      type: 'config',
    });

    res.status(201).json(company);
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const company = await Company.findByPk(req.params.id);
    if (!company) return res.status(404).json({ error: 'Empresa no encontrada' });

    const allowedFields = [
      'businessName', 'commercialName', 'sector', 'country', 'constitutionDate',
      'phone', 'secondaryPhone', 'email', 'website', 'fiscalAddress',
      'timezone', 'currency', 'weekStartDay', 'payDay', 'logo',
    ];

    const changes = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        changes[field] = req.body[field];
      }
    });

    await company.update(changes);

    await AuditLog.create({
      companyId: company.id,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Empresa actualizada',
      detail: `Se actualizó la empresa ${company.businessName}`,
      type: 'config',
    });

    res.json(company);
  } catch (err) {
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { status, kycStatus } = req.body;
    
    const company = await Company.findByPk(req.params.id);
    if (!company) return res.status(404).json({ error: 'Empresa no encontrada' });

    const updates = {};
    
    // Actualizar status si se provee
    if (status) {
      if (!['activa', 'suspendida', 'pendiente', 'rechazada'].includes(status)) {
        return res.status(400).json({ error: 'Estado inválido' });
      }
      // El ENUM del modelo Company solo permite activa/suspendida/pendiente.
      // 'rechazada' se persiste como 'suspendida' pero se registra como rechazada.
      updates.status = status === 'rechazada' ? 'suspendida' : status;
    }
    
    // Actualizar kycStatus si se provee
    if (kycStatus) {
      if (!['pending', 'in_review', 'approved', 'rejected'].includes(kycStatus)) {
        return res.status(400).json({ error: 'Estado KYC inválido' });
      }
      updates.kycStatus = kycStatus;
      if (kycStatus === 'approved') {
        updates.kycCompletedAt = new Date();
      }
    }

    await company.update(updates);

    const detail = status 
      ? `Se cambió el estado de ${company.businessName} a ${status}`
      : `Se cambió el estado KYC de ${company.businessName} a ${kycStatus}`;

    await AuditLog.create({
      companyId: company.id,
      userId: req.user.id,
      userRole: req.user.role,
      action: status ? `Estado cambiado a ${status}` : `KYC cambiado a ${kycStatus}`,
      detail,
      type: 'config',
    });

    res.json(company);
  } catch (err) {
    next(err);
  }
};

exports.getMyProfile = async (req, res, next) => {
  try {
    const company = await Company.findByPk(req.user.companyId, {
      include: [
        { model: User, attributes: ['id', 'name', 'email', 'role', 'status'] },
      ],
    });
    if (!company) return res.status(404).json({ error: 'Empresa no encontrada' });
    res.json(company);
  } catch (err) {
    next(err);
  }
};

exports.updateMyProfile = async (req, res, next) => {
  try {
    const company = await Company.findByPk(req.user.companyId);
    if (!company) return res.status(404).json({ error: 'Empresa no encontrada' });

    const allowedFields = [
      'businessName', 'commercialName', 'sector', 'country', 'constitutionDate',
      'phone', 'secondaryPhone', 'email', 'website', 'fiscalAddress',
      'timezone', 'currency', 'weekStartDay', 'payDay',
    ];

    const changes = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        changes[field] = req.body[field];
      }
    });

    await company.update(changes);

    await AuditLog.create({
      companyId: company.id,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Perfil actualizado',
      detail: 'Se actualizó el perfil de la empresa',
      type: 'config',
    });

    res.json(company);
  } catch (err) {
    next(err);
  }
};
