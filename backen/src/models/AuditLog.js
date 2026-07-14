const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  userRole: {
    type: DataTypes.STRING,
  },
  action: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  detail: {
    type: DataTypes.TEXT,
  },
  type: {
    type: DataTypes.ENUM('auth', 'config', 'employee', 'sync', 'report', 'support', 'payment'),
    allowNull: false,
  },
  ip: {
    type: DataTypes.STRING,
  },
  device: {
    type: DataTypes.STRING,
  },
  oldVal: {
    type: DataTypes.TEXT,
  },
  newVal: {
    type: DataTypes.TEXT,
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

module.exports = AuditLog;
