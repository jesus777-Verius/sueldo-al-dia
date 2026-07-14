const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const DeductionReport = sequelize.define('DeductionReport', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  periodStart: {
    type: DataTypes.DATEONLY,
  },
  periodEnd: {
    type: DataTypes.DATEONLY,
  },
  totalAdvances: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  totalCommissions: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  details: {
    type: DataTypes.TEXT,
    defaultValue: '[]',
  },
});

module.exports = DeductionReport;
