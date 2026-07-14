const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Department = sequelize.define('Department', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  limitPct: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 100.00,
  },
  budget: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0,
  },
  manager: {
    type: DataTypes.STRING,
  },
  color: {
    type: DataTypes.STRING,
  },
  icon: {
    type: DataTypes.STRING,
  },
});

module.exports = Department;
