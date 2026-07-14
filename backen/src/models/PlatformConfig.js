const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const PlatformConfig = sequelize.define('PlatformConfig', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  commissionPct: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 1.00,
  },
  commissionFlat: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 1.50,
  },
  globalLimitPct: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 40.00,
  },
  maxTransactionAmount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 5000.00,
  },
  minTransactionAmount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 1.00,
  },
  platformStatus: {
    type: DataTypes.ENUM('operativa', 'mantenimiento', 'pausada'),
    defaultValue: 'operativa',
  },
  processingMode: {
    type: DataTypes.ENUM('automatico', 'manual'),
    defaultValue: 'automatico',
  },
  notifyCompanies: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

module.exports = PlatformConfig;
