const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Integration = sequelize.define('Integration', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
    unique: true,
  },
  endpoint: {
    type: DataTypes.STRING,
  },
  apiKey: {
    type: DataTypes.STRING,
  },
  lastSyncAt: {
    type: DataTypes.DATE,
  },
  status: {
    type: DataTypes.ENUM('connected', 'disconnected', 'error'),
    defaultValue: 'disconnected',
  },
  notificationSettings: {
    type: DataTypes.TEXT,
    defaultValue: '{}',
  },
  preferences: {
    type: DataTypes.TEXT,
    defaultValue: '{}',
  },
});

module.exports = Integration;
