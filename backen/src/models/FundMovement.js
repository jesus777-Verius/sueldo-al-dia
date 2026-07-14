const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const FundMovement = sequelize.define('FundMovement', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  fundId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  date: {
    type: DataTypes.DATEONLY,
  },
  type: {
    type: DataTypes.ENUM('deposit', 'retention', 'release', 'adjustment'),
    allowNull: false,
  },
  concept: {
    type: DataTypes.STRING,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  resultingBalance: {
    type: DataTypes.DECIMAL(12, 2),
  },
});

module.exports = FundMovement;
