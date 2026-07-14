const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Transaction = sequelize.define('Transaction', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  employeeId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  operatorId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  amountRequested: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  commission: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 1.50,
  },
  amountSent: {
    type: DataTypes.DECIMAL(12, 2),
  },
  method: {
    type: DataTypes.ENUM('PagoMovil', 'Transferencia', 'Zelle'),
    defaultValue: 'PagoMovil',
  },
  reference: {
    type: DataTypes.STRING,
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'paid', 'rejected', 'completed'),
    defaultValue: 'pending',
  },
  date: {
    type: DataTypes.DATEONLY,
  },
  time: {
    type: DataTypes.TIME,
  },
  rejectionReason: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
});

module.exports = Transaction;
