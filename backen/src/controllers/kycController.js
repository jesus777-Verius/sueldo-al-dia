const { EmployeeKYC, CompanyKYC, User, Company, Notification } = require('../models');

const today = () => new Date().toISOString().split('T')[0];
const nowTime = () => new Date().toTimeString().split(' ')[0];

// Notificación helper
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

// ==================== EMPLOYEE KYC ====================

// Crear/actualizar KYC de empleado
exports.submitEmployeeKYC = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      fullName,
      documentType,
      documentNumber,
      dateOfBirth,
      nationality,
      phone,
      address,
      city,
      state,
      postalCode,
      documentFrontPhoto,
      documentBackPhoto,
      selfiePhoto,
      addressProofPhoto,
    } = req.body;

    // Validaciones básicas
    if (!fullName || !documentNumber || !dateOfBirth || !phone || !address || !city || !state) {
      return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }

    if (!documentFrontPhoto || !selfiePhoto || !addressProofPhoto) {
      return res.status(400).json({ error: 'Faltan documentos obligatorios: foto de cédula (frente), selfie y comprobante de domicilio' });
    }

    // Buscar si ya existe un KYC para este usuario
    let kyc = await EmployeeKYC.findOne({ where: { userId } });

    if (kyc) {
      // Actualizar si está en estado rechazado o pendiente
      if (kyc.status === 'approved') {
        return res.status(400).json({ error: 'Tu KYC ya ha sido aprobado. No puedes modificarlo.' });
      }

      await kyc.update({
        fullName,
        documentType: documentType || 'V',
        documentNumber,
        dateOfBirth,
        nationality: nationality || 'Venezolana',
        phone,
        address,
        city,
        state,
        postalCode,
        documentFrontPhoto,
        documentBackPhoto,
        selfiePhoto,
        addressProofPhoto,
        status: 'pending',
        submittedAt: new Date(),
        rejectionReason: null,
      });
    } else {
      // Crear nuevo
      kyc = await EmployeeKYC.create({
        userId,
        fullName,
        documentType: documentType || 'V',
        documentNumber,
        dateOfBirth,
        nationality: nationality || 'Venezolana',
        phone,
        address,
        city,
        state,
        postalCode,
        documentFrontPhoto,
        documentBackPhoto,
        selfiePhoto,
        addressProofPhoto,
        status: 'pending',
      });
    }

    // Actualizar estado en User
    await User.update(
      { kycStatus: 'pending', kycCompletedAt: new Date() },
      { where: { id: userId } }
    );

    // AUTO-APROBAR AUTOMÁTICAMENTE (SIMULACIÓN PARA DEMO)
    // En producción, esto lo haría un operador manualmente
    setTimeout(async () => {
      try {
        await kyc.update({
          status: 'approved',
          reviewedBy: userId, // Auto-aprobado
          reviewedAt: new Date(),
        });

        await User.update(
          { kycStatus: 'approved' },
          { where: { id: userId } }
        );

        console.log(`✅ KYC auto-aprobado para usuario ${userId}`);
      } catch (err) {
        console.error('Error en auto-aprobación:', err);
      }
    }, 3000); // 3 segundos

    res.json({
      message: 'KYC enviado exitosamente. En breve revisaremos tu información.',
      kyc: {
        id: kyc.id,
        status: kyc.status,
        submittedAt: kyc.submittedAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Obtener estado de KYC del empleado
exports.getEmployeeKYC = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const kyc = await EmployeeKYC.findOne({
      where: { userId },
      attributes: { exclude: ['documentFrontPhoto', 'documentBackPhoto', 'selfiePhoto', 'addressProofPhoto'] },
    });

    if (!kyc) {
      return res.json({ status: 'not_started' });
    }

    res.json(kyc);
  } catch (err) {
    next(err);
  }
};

// Aprobar KYC de empleado (solo super_admin u operador)
exports.approveEmployeeKYC = async (req, res, next) => {
  try {
    const { id } = req.params;

    const kyc = await EmployeeKYC.findByPk(id);
    if (!kyc) return res.status(404).json({ error: 'KYC no encontrado' });

    if (kyc.status === 'approved') {
      return res.status(400).json({ error: 'Este KYC ya está aprobado' });
    }

    await kyc.update({
      status: 'approved',
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      rejectionReason: null,
    });

    // Actualizar estado en User
    await User.update(
      { kycStatus: 'approved' },
      { where: { id: kyc.userId } }
    );

    res.json({ message: 'KYC aprobado exitosamente', kyc });
  } catch (err) {
    next(err);
  }
};

// Rechazar KYC de empleado
exports.rejectEmployeeKYC = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason || rejectionReason.trim().length < 10) {
      return res.status(400).json({ error: 'Debes proporcionar un motivo de rechazo (mínimo 10 caracteres)' });
    }

    const kyc = await EmployeeKYC.findByPk(id);
    if (!kyc) return res.status(404).json({ error: 'KYC no encontrado' });

    await kyc.update({
      status: 'rejected',
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      rejectionReason: rejectionReason.trim(),
    });

    // Actualizar estado en User
    await User.update(
      { kycStatus: 'rejected' },
      { where: { id: kyc.userId } }
    );

    res.json({ message: 'KYC rechazado', kyc });
  } catch (err) {
    next(err);
  }
};

// ==================== COMPANY KYC ====================

// Crear/actualizar KYC de empresa
exports.submitCompanyKYC = async (req, res, next) => {
  try {
    const companyId = req.user.companyId;
    if (!companyId) {
      return res.status(400).json({ error: 'Usuario no asociado a una empresa' });
    }

    const {
      businessName,
      commercialName,
      rif,
      businessType,
      incorporationDate,
      fiscalAddress,
      city,
      state,
      postalCode,
      legalRepName,
      legalRepDocument,
      legalRepPosition,
      legalRepPhone,
      legalRepEmail,
      rifDocument,
      commercialRegistryDocument,
      legalRepIdDocument,
      addressProofDocument,
      bankReferenceDocument,
    } = req.body;

    // Validaciones
    if (!businessName || !rif || !businessType || !fiscalAddress || !city || !state) {
      return res.status(400).json({ error: 'Faltan campos obligatorios de la empresa' });
    }

    if (!legalRepName || !legalRepDocument || !legalRepPhone || !legalRepEmail) {
      return res.status(400).json({ error: 'Faltan datos del representante legal' });
    }

    if (!rifDocument || !commercialRegistryDocument || !legalRepIdDocument || !addressProofDocument) {
      return res.status(400).json({ error: 'Faltan documentos obligatorios' });
    }

    // Buscar si ya existe un KYC para esta empresa
    let kyc = await CompanyKYC.findOne({ where: { companyId } });

    if (kyc) {
      if (kyc.status === 'approved') {
        return res.status(400).json({ error: 'El KYC de tu empresa ya ha sido aprobado. No puedes modificarlo.' });
      }

      await kyc.update({
        businessName,
        commercialName,
        rif,
        businessType,
        incorporationDate,
        fiscalAddress,
        city,
        state,
        postalCode,
        legalRepName,
        legalRepDocument,
        legalRepPosition: legalRepPosition || 'Presidente',
        legalRepPhone,
        legalRepEmail,
        rifDocument,
        commercialRegistryDocument,
        legalRepIdDocument,
        addressProofDocument,
        bankReferenceDocument,
        status: 'pending',
        submittedAt: new Date(),
        rejectionReason: null,
      });
    } else {
      kyc = await CompanyKYC.create({
        companyId,
        businessName,
        commercialName,
        rif,
        businessType,
        incorporationDate,
        fiscalAddress,
        city,
        state,
        postalCode,
        legalRepName,
        legalRepDocument,
        legalRepPosition: legalRepPosition || 'Presidente',
        legalRepPhone,
        legalRepEmail,
        rifDocument,
        commercialRegistryDocument,
        legalRepIdDocument,
        addressProofDocument,
        bankReferenceDocument,
        status: 'pending',
      });
    }

    // Actualizar estado en Company
    await Company.update(
      { kycStatus: 'pending', kycCompletedAt: new Date() },
      { where: { id: companyId } }
    );

    res.json({
      message: 'KYC de empresa enviado exitosamente. En breve revisaremos la información.',
      kyc: {
        id: kyc.id,
        status: kyc.status,
        submittedAt: kyc.submittedAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Obtener estado de KYC de empresa
exports.getCompanyKYC = async (req, res, next) => {
  try {
    const companyId = req.user.companyId || req.params.companyId;
    if (!companyId) {
      return res.status(400).json({ error: 'No se especificó una empresa' });
    }

    const kyc = await CompanyKYC.findOne({
      where: { companyId },
      attributes: { exclude: ['rifDocument', 'commercialRegistryDocument', 'legalRepIdDocument', 'addressProofDocument', 'bankReferenceDocument'] },
    });

    if (!kyc) {
      return res.json({ status: 'not_started' });
    }

    res.json(kyc);
  } catch (err) {
    next(err);
  }
};

// Aprobar KYC de empresa (solo super_admin)
exports.approveCompanyKYC = async (req, res, next) => {
  try {
    const { id } = req.params;

    const kyc = await CompanyKYC.findByPk(id);
    if (!kyc) return res.status(404).json({ error: 'KYC no encontrado' });

    if (kyc.status === 'approved') {
      return res.status(400).json({ error: 'Este KYC ya está aprobado' });
    }

    await kyc.update({
      status: 'approved',
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      rejectionReason: null,
    });

    // Actualizar estado en Company
    await Company.update(
      { kycStatus: 'approved', status: 'activa' },
      { where: { id: kyc.companyId } }
    );

    res.json({ message: 'KYC de empresa aprobado exitosamente', kyc });
  } catch (err) {
    next(err);
  }
};

// Rechazar KYC de empresa
exports.rejectCompanyKYC = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason || rejectionReason.trim().length < 10) {
      return res.status(400).json({ error: 'Debes proporcionar un motivo de rechazo (mínimo 10 caracteres)' });
    }

    const kyc = await CompanyKYC.findByPk(id);
    if (!kyc) return res.status(404).json({ error: 'KYC no encontrado' });

    await kyc.update({
      status: 'rejected',
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      rejectionReason: rejectionReason.trim(),
    });

    // Actualizar estado en Company
    await Company.update(
      { kycStatus: 'rejected' },
      { where: { id: kyc.companyId } }
    );

    res.json({ message: 'KYC de empresa rechazado', kyc });
  } catch (err) {
    next(err);
  }
};

// Listar todos los KYC pendientes (super_admin/operador)
exports.listPendingKYCs = async (req, res, next) => {
  try {
    const { type } = req.query; // 'employee' o 'company'

    let result = {};

    if (!type || type === 'employee') {
      const employeeKYCs = await EmployeeKYC.findAll({
        where: { status: 'pending' },
        include: [{ model: User, attributes: ['id', 'name', 'email'] }],
        order: [['submittedAt', 'DESC']],
      });
      result.employees = employeeKYCs;
    }

    if (!type || type === 'company') {
      const companyKYCs = await CompanyKYC.findAll({
        where: { status: 'pending' },
        include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName'] }],
        order: [['submittedAt', 'DESC']],
      });
      result.companies = companyKYCs;
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
};
