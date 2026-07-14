const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Employee = sequelize.define('Employee', {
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
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  ci: {
    type: DataTypes.STRING,
  },
  email: {
    type: DataTypes.STRING,
  },
  phone: {
    type: DataTypes.STRING,
  },
  salary: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  daysWorked: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  limitPct: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 40.00,
  },
  hireDate: {
    type: DataTypes.DATEONLY,
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  status: {
    type: DataTypes.ENUM('pendiente', 'activo', 'inactivo', 'suspendido'),
    defaultValue: 'activo',
  },
  deptId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  position: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  profilePhoto: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  paymentMethodType: {
    type: DataTypes.ENUM('PagoMovil', 'Transferencia', 'Zelle', 'Efectivo'),
    allowNull: true,
  },
  paymentBank: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  paymentAccountNumber: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  paymentPhone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  paymentHolderId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  paymentHolderName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

module.exports = Employee;
