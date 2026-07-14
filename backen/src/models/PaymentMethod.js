const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const PaymentMethod = sequelize.define('PaymentMethod', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  type: {
    type: DataTypes.ENUM('PagoMovil', 'Transferencia', 'Zelle'),
    allowNull: false,
  },
  bank: {
    type: DataTypes.STRING,
  },
  accountNumber: {
    type: DataTypes.STRING,
  },
  phone: {
    type: DataTypes.STRING,
  },
  holderId: {
    type: DataTypes.STRING,
  },
  holderName: {
    type: DataTypes.STRING,
  },
  status: {
    type: DataTypes.ENUM('verified', 'pending'),
    defaultValue: 'pending',
  },
});

module.exports = PaymentMethod;
