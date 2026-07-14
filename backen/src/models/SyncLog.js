const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const SyncLog = sequelize.define('SyncLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  integrationId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  date: {
    type: DataTypes.DATE,
  },
  type: {
    type: DataTypes.ENUM('auto', 'manual'),
    defaultValue: 'auto',
  },
  detail: {
    type: DataTypes.TEXT,
  },
  recordsCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  status: {
    type: DataTypes.ENUM('success', 'error'),
    defaultValue: 'success',
  },
});

module.exports = SyncLog;
