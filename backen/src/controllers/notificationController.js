const { Notification, User, Employee } = require('../models');
const { Op } = require('sequelize');

exports.list = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { type, read } = req.query;

    const where = { companyId };
    if (type) where.type = type;
    if (read !== undefined) where.read = read === 'true';

    const notifications = await Notification.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: 50,
    });
    res.json(notifications);
  } catch (err) {
    next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    const notification = await Notification.findByPk(req.params.id);
    if (!notification) return res.status(404).json({ error: 'Notificación no encontrada' });
    await notification.update({ read: true });
    res.json(notification);
  } catch (err) {
    next(err);
  }
};

exports.markAllRead = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    await Notification.update({ read: true }, { where: { companyId, read: false } });
    res.json({ message: 'Todas las notificaciones marcadas como leídas' });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const notification = await Notification.findByPk(req.params.id);
    if (!notification) return res.status(404).json({ error: 'Notificación no encontrada' });
    await notification.destroy();
    res.json({ message: 'Notificación eliminada' });
  } catch (err) {
    next(err);
  }
};

// Notificaciones para empleados
exports.getMyNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findByPk(userId, { attributes: ['id', 'companyId', 'employeeId'] });
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });

    const where = {
      [Op.or]: [
        { userId },
        ...(user.companyId ? [{ companyId: user.companyId }] : []),
      ],
    };
    
    const notifications = await Notification.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: 50,
    });
    
    res.json(notifications);
  } catch (err) {
    next(err);
  }
};

exports.markMyNotificationAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const notification = await Notification.findOne({
      where: { id, userId },
    });
    
    if (!notification) {
      return res.status(404).json({ error: 'Notificación no encontrada' });
    }
    
    await notification.update({ read: true });
    res.json(notification);
  } catch (err) {
    next(err);
  }
};

exports.markAllMyNotificationsAsRead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    await Notification.update(
      { read: true },
      { where: { userId, read: false } }
    );
    
    res.json({ message: 'Todas las notificaciones marcadas como leídas' });
  } catch (err) {
    next(err);
  }
};
