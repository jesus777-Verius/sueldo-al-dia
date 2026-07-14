const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const GuaranteeFund = sequelize.define('GuaranteeFund', {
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
  currentBalance: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  committedAmount: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  minimumRequired: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
});

module.exports = GuaranteeFund;
