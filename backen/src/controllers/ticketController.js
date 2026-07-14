const { Ticket, TicketMessage, Company, AuditLog } = require('../models');

exports.listByCompany = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const tickets = await Ticket.findAll({
      where: { companyId },
      order: [['createdAt', 'DESC']],
    });
    res.json(tickets);
  } catch (err) {
    next(err);
  }
};

exports.listPending = async (req, res, next) => {
  try {
    const tickets = await Ticket.findAll({
      where: { status: ['open', 'inProgress'] },
      include: [{ model: Company, attributes: ['id', 'businessName'] }],
      order: [['createdAt', 'ASC']],
    });
    res.json(tickets);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id, {
      include: [{ model: TicketMessage }],
    });
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });
    res.json(ticket);
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { subject, priority, message } = req.body;

    const ticket = await Ticket.create({
      companyId,
      subject,
      priority: priority || 'media',
      date: new Date().toISOString().split('T')[0],
    });

    if (message) {
      await TicketMessage.create({
        ticketId: ticket.id,
        from: req.user.name || req.user.email,
        text: message,
        time: new Date().toTimeString().split(' ')[0],
      });
    }

    await AuditLog.create({
      companyId,
      userId: req.user.id,
      userRole: req.user.role,
      action: 'Ticket creado',
      detail: `Ticket: ${subject}`,
      type: 'support',
    });

    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
};

// Crear ticket a plataforma (sin companyId)
exports.createPlatformTicket = async (req, res, next) => {
  try {
    const { subject, priority, message, employeeId } = req.body;

    // Para tickets de plataforma, usar un companyId especial o null
    // Vamos a usar el companyId del empleado pero marcarlo como ticket de plataforma
    const User = require('../models/User');
    const employee = await User.findOne({ where: { employeeId } });
    
    if (!employee) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }

    const ticket = await Ticket.create({
      companyId: employee.companyId,
      subject: `[PLATAFORMA] ${subject}`,
      priority: priority || 'media',
      date: new Date().toISOString().split('T')[0],
    });

    if (message) {
      await TicketMessage.create({
        ticketId: ticket.id,
        from: req.user.name || req.user.email,
        text: message,
        time: new Date().toTimeString().split(' ')[0],
      });
    }

    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
};

// Obtener tickets del empleado
exports.getMyTickets = async (req, res, next) => {
  try {
    const { employeeId } = req.user;
    
    if (!employeeId) {
      return res.json([]);
    }

    // Obtener todos los tickets de la empresa del empleado
    const User = require('../models/User');
    const employee = await User.findByPk(req.user.id);
    
    if (!employee || !employee.companyId) {
      return res.json([]);
    }

    const tickets = await Ticket.findAll({
      where: { companyId: employee.companyId },
      order: [['createdAt', 'DESC']],
    });

    res.json(tickets);
  } catch (err) {
    next(err);
  }
};

exports.addMessage = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });

    const { text } = req.body;
    const message = await TicketMessage.create({
      ticketId: ticket.id,
      from: req.user.name || req.user.email,
      text,
      time: new Date().toTimeString().split(' ')[0],
    });

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByPk(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket no encontrado' });

    const { status, operatorId } = req.body;
    const updates = { status };
    if (operatorId) updates.operatorId = operatorId;

    await ticket.update(updates);
    res.json(ticket);
  } catch (err) {
    next(err);
  }
};
