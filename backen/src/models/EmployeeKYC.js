const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const EmployeeKYC = sequelize.define('EmployeeKYC', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  // Datos personales
  fullName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  documentType: {
    type: DataTypes.ENUM('V', 'E', 'P', 'J'),
    allowNull: false,
    defaultValue: 'V',
  },
  documentNumber: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  dateOfBirth: {
    type: DataTypes.DATEONLY,
    allowNull: false,
  },
  nationality: {
    type: DataTypes.STRING,
    defaultValue: 'Venezolana',
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  
  // Dirección
  address: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  state: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  postalCode: {
    type: DataTypes.STRING,
  },
  
  // Documentos (URLs o base64)
  documentFrontPhoto: {
    type: DataTypes.TEXT, // URL o base64
    allowNull: false,
  },
  documentBackPhoto: {
    type: DataTypes.TEXT,
  },
  selfiePhoto: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  addressProofPhoto: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  
  // Estado de verificación
  status: {
    type: DataTypes.ENUM('pending', 'in_review', 'approved', 'rejected'),
    defaultValue: 'pending',
  },
  rejectionReason: {
    type: DataTypes.TEXT,
  },
  reviewedBy: {
    type: DataTypes.UUID,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  reviewedAt: {
    type: DataTypes.DATE,
  },
  
  // Metadatos
  submittedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'employee_kyc',
  timestamps: true,
});

module.exports = EmployeeKYC;
