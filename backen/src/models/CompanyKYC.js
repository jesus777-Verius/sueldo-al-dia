const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const CompanyKYC = sequelize.define('CompanyKYC', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'companies',
      key: 'id',
    },
  },
  
  // Datos de la empresa
  businessName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  commercialName: {
    type: DataTypes.STRING,
  },
  rif: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  businessType: {
    type: DataTypes.ENUM('C.A.', 'S.R.L.', 'S.A.', 'Asociación Civil', 'Fundación', 'Cooperativa', 'Otro'),
    allowNull: false,
  },
  incorporationDate: {
    type: DataTypes.DATEONLY,
  },
  
  // Dirección fiscal
  fiscalAddress: {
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
  
  // Representante legal
  legalRepName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  legalRepDocument: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  legalRepPosition: {
    type: DataTypes.STRING,
    defaultValue: 'Presidente',
  },
  legalRepPhone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  legalRepEmail: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  
  // Documentos (URLs o base64)
  rifDocument: {
    type: DataTypes.TEXT, // Copia del RIF
    allowNull: false,
  },
  commercialRegistryDocument: {
    type: DataTypes.TEXT, // Registro mercantil
    allowNull: false,
  },
  legalRepIdDocument: {
    type: DataTypes.TEXT, // Cédula del representante
    allowNull: false,
  },
  addressProofDocument: {
    type: DataTypes.TEXT, // Comprobante de domicilio fiscal
    allowNull: false,
  },
  bankReferenceDocument: {
    type: DataTypes.TEXT, // Referencia bancaria (opcional)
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
  tableName: 'company_kyc',
  timestamps: true,
});

module.exports = CompanyKYC;
