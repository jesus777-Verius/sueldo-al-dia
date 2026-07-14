const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('super_admin', 'operador', 'empresa_admin', 'empresa_rrhh', 'empresa_viewer', 'empleado'),
    allowNull: false,
    defaultValue: 'empleado',
  },
  status: {
    type: DataTypes.ENUM('activo', 'inactivo', 'suspendido'),
    defaultValue: 'activo',
  },
  lastAccess: {
    type: DataTypes.DATE,
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'company_id',
  },
  phone: {
    type: DataTypes.STRING,
  },
  twoFactorSecret: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'two_factor_secret',
  },
  twoFactorEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'two_factor_enabled',
  },
  resetToken: {
    type: DataTypes.STRING,
    allowNull: true,
    field: 'reset_token',
  },
  resetTokenExpiry: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'reset_token_expiry',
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
  // Referencia al registro de empleado
  employeeId: {
    type: DataTypes.UUID,
    allowNull: true,
    field: 'employeeId',
  },
  // Cédula de identidad
  ci: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  // Foto de perfil (base64)
  profilePhoto: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'profilePhoto',
  },
  // Configuración de notificaciones
  emailNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'email_notifications',
  },
  pushNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'push_notifications',
  },
  // Biometría
  biometricEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    field: 'biometric_enabled',
  },
  biometricCredentialId: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'biometric_credential_id',
  },
  biometricPublicKey: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'biometric_public_key',
  },
  biometricAuthenticatorData: {
    type: DataTypes.TEXT,
    allowNull: true,
    field: 'biometric_authenticator_data',
  },
});

module.exports = User;
