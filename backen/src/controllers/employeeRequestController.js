const { EmployeeCompanyRequest, Company, User, Employee, Department, Notification, EmployeeKYC } = require('../models');
const { Op } = require('sequelize');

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

// Buscar empresas (empleados buscan su empresa)
exports.searchCompanies = async (req, res, next) => {
  try {
    const { q } = req.query; // Query de búsqueda

    if (!q || q.trim().length < 2) {
      return res.status(400).json({ error: 'Debes ingresar al menos 2 caracteres para buscar' });
    }

    const query = q.trim();

    // Buscar por nombre comercial, razón social o RIF
    const companies = await Company.findAll({
      where: {
        [Op.or]: [
          { businessName: { [Op.like]: `%${query}%` } },
          { commercialName: { [Op.like]: `%${query}%` } },
          { rif: { [Op.like]: `%${query}%` } },
        ],
        status: 'activa', // Solo empresas activas
        kycStatus: 'approved', // Solo empresas verificadas
      },
      attributes: ['id', 'businessName', 'commercialName', 'rif', 'sector', 'logo'],
      limit: 20,
    });

    res.json(companies);
  } catch (err) {
    next(err);
  }
};

// Enviar solicitud de vinculación (empleado solicita unirse a una empresa)
exports.sendRequest = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      companyId,
      position,
      departmentName,
      hireDate,
      monthlySalary,
      message,
    } = req.body;

    // Validaciones
    if (!companyId) {
      return res.status(400).json({ error: 'Debes especificar una empresa' });
    }

    // Verificar que el usuario tenga KYC aprobado
    const user = await User.findByPk(userId);
    if (user.kycStatus !== 'approved') {
      return res.status(400).json({ error: 'Debes completar y aprobar tu verificación KYC antes de enviar solicitudes' });
    }

    // Obtener datos del KYC del empleado
    const kyc = await EmployeeKYC.findOne({ where: { userId } });
    if (!kyc) {
      return res.status(400).json({ error: 'No se encontró tu información de verificación' });
    }

    // Verificar que la empresa existe y está activa
    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({ error: 'Empresa no encontrada' });
    }

    if (company.status !== 'activa' || company.kycStatus !== 'approved') {
      return res.status(400).json({ error: 'La empresa no está disponible para recibir solicitudes' });
    }

    // Verificar si ya existe una solicitud pendiente o aprobada
    const existingRequest = await EmployeeCompanyRequest.findOne({
      where: {
        employeeUserId: userId,
        companyId,
        status: { [Op.in]: ['pending', 'approved'] },
      },
    });

    if (existingRequest) {
      if (existingRequest.status === 'approved') {
        return res.status(400).json({ error: 'Ya estás vinculado a esta empresa' });
      }
      return res.status(400).json({ error: 'Ya tienes una solicitud pendiente con esta empresa' });
    }

    // Crear la solicitud
    const request = await EmployeeCompanyRequest.create({
      employeeUserId: userId,
      companyId,
      employeeName: kyc.fullName,
      employeeDocument: `${kyc.documentType}-${kyc.documentNumber}`,
      employeeEmail: user.email,
      employeePhone: kyc.phone,
      position,
      departmentName,
      hireDate,
      monthlySalary,
      message,
      status: 'pending',
    });

    // Notificar a la empresa
    await notifyCompany(
      companyId,
      'Empleado',
      'Nueva solicitud de vinculación',
      `${kyc.fullName} ha solicitado unirse a tu empresa${position ? ` como ${position}` : ''}.`,
      'person_add'
    );

    res.status(201).json({
      message: 'Solicitud enviada exitosamente. La empresa revisará tu información.',
      request: {
        id: request.id,
        companyName: company.commercialName || company.businessName,
        status: request.status,
        requestDate: request.requestDate,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Obtener solicitudes del empleado (ver estado de mis solicitudes)
exports.getMyRequests = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const requests = await EmployeeCompanyRequest.findAll({
      where: { employeeUserId: userId },
      include: [{ model: Company, attributes: ['id', 'businessName', 'commercialName', 'logo', 'rif'] }],
      order: [['requestDate', 'DESC']],
    });

    res.json(requests);
  } catch (err) {
    next(err);
  }
};

// Listar solicitudes de una empresa (empresa_admin / empresa_rrhh)
exports.getCompanyRequests = async (req, res, next) => {
  try {
    const companyId = req.user.companyId;
    if (!companyId) {
      return res.status(400).json({ error: 'Usuario no asociado a una empresa' });
    }

    const { status } = req.query; // 'pending', 'approved', 'rejected' o todas

    const where = { companyId };
    if (status) where.status = status;

    const requests = await EmployeeCompanyRequest.findAll({
      where,
      include: [
        {
          model: User,
          as: 'EmployeeUser',
          attributes: ['id', 'name', 'email', 'kycStatus'],
        },
      ],
      order: [['requestDate', 'DESC']],
    });

    res.json(requests);
  } catch (err) {
    next(err);
  }
};

// Aprobar solicitud (empresa_admin / empresa_rrhh)
exports.approveRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const {
      departmentId,
      salary,
      daysWorked,
      limitPct,
    } = req.body;

    if (!companyId) {
      return res.status(400).json({ error: 'Usuario no asociado a una empresa' });
    }

    // Buscar la solicitud
    const request = await EmployeeCompanyRequest.findOne({
      where: { id, companyId },
      include: [{ model: User, as: 'EmployeeUser' }],
    });

    if (!request) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Esta solicitud ya fue procesada' });
    }

    // Verificar si ya existe un empleado con este usuario en la empresa
    const existingEmployee = await Employee.findOne({
      where: { userId: request.employeeUserId, companyId },
    });

    if (existingEmployee) {
      return res.status(400).json({ error: 'Este empleado ya está registrado en tu empresa' });
    }

    // Crear el empleado en la base de datos
    const employee = await Employee.create({
      companyId,
      userId: request.employeeUserId,
      name: request.employeeName,
      ci: request.employeeDocument,
      email: request.employeeEmail,
      phone: request.employeePhone,
      deptId: departmentId || null,
      salary: salary || request.monthlySalary || 0,
      daysWorked: daysWorked || 0,
      limitPct: limitPct || 40,
      hireDate: request.hireDate || today(),
      active: true,
    });

    // Actualizar la solicitud
    await request.update({
      status: 'approved',
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      createdEmployeeId: employee.id,
    });

    // Vincular al usuario con la empresa
    await User.update(
      { companyId },
      { where: { id: request.employeeUserId } }
    );

    res.json({
      message: 'Solicitud aprobada. El empleado ha sido agregado a tu empresa.',
      employee: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Rechazar solicitud (empresa_admin / empresa_rrhh)
exports.rejectRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const { rejectionReason } = req.body;

    if (!companyId) {
      return res.status(400).json({ error: 'Usuario no asociado a una empresa' });
    }

    if (!rejectionReason || rejectionReason.trim().length < 10) {
      return res.status(400).json({ error: 'Debes proporcionar un motivo de rechazo (mínimo 10 caracteres)' });
    }

    // Buscar la solicitud
    const request = await EmployeeCompanyRequest.findOne({
      where: { id, companyId },
    });

    if (!request) {
      return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Esta solicitud ya fue procesada' });
    }

    // Actualizar la solicitud
    await request.update({
      status: 'rejected',
      reviewedBy: req.user.id,
      reviewedAt: new Date(),
      rejectionReason: rejectionReason.trim(),
    });

    res.json({
      message: 'Solicitud rechazada',
      request,
    });
  } catch (err) {
    next(err);
  }
};
