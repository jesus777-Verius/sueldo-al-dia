const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Notification = sequelize.define('Notification', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: true, // Puede ser null para notificaciones de empleado
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: true, // Para notificaciones dirigidas a usuarios específicos
  },
  type: {
    type: DataTypes.ENUM('alerta', 'pago', 'empleado', 'sincronizacion', 'seguridad', 'recordatorio', 'sistema', 'error', 'success', 'warning', 'info'),
    allowNull: false,
  },
  icon: {
    type: DataTypes.STRING,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
  },
  message: {
    type: DataTypes.TEXT, // Mensaje principal de la notificación
  },
  time: {
    type: DataTypes.TIME,
  },
  date: {
    type: DataTypes.DATEONLY,
  },
  read: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
});

module.exports = Notification;
