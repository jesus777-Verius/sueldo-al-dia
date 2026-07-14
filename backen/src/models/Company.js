const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Company = sequelize.define('Company', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  rif: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  businessName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  commercialName: {
    type: DataTypes.STRING,
  },
  sector: {
    type: DataTypes.STRING,
  },
  country: {
    type: DataTypes.STRING,
    defaultValue: 'Venezuela',
  },
  constitutionDate: {
    type: DataTypes.DATEONLY,
  },
  phone: {
    type: DataTypes.STRING,
  },
  secondaryPhone: {
    type: DataTypes.STRING,
  },
  email: {
    type: DataTypes.STRING,
  },
  website: {
    type: DataTypes.STRING,
  },
  fiscalAddress: {
    type: DataTypes.TEXT,
  },
  timezone: {
    type: DataTypes.STRING,
    defaultValue: 'America/Caracas',
  },
  currency: {
    type: DataTypes.STRING,
    defaultValue: 'VES',
  },
  weekStartDay: {
    type: DataTypes.STRING,
    defaultValue: 'Lunes',
  },
  payDay: {
    type: DataTypes.STRING,
    defaultValue: 'Viernes',
  },
  logo: {
    type: DataTypes.STRING,
  },
  status: {
    type: DataTypes.ENUM('activa', 'suspendida', 'pendiente'),
    defaultValue: 'pendiente',
  },
  // Estado de verificación KYC
  kycStatus: {
    type: DataTypes.ENUM('pending', 'in_review', 'approved', 'rejected'),
    defaultValue: 'pending',
    field: 'kyc_status',
  },
  kycCompletedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'kyc_completed_at',
  },
});

module.exports = Company;
