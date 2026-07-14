const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const EmployeeCompanyRequest = sequelize.define('EmployeeCompanyRequest', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  employeeUserId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
  },
  companyId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'companies',
      key: 'id',
    },
  },
  
  // Datos del empleado en el momento de la solicitud
  employeeName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  employeeDocument: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  employeeEmail: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  employeePhone: {
    type: DataTypes.STRING,
  },
  
  // Información adicional
  position: {
    type: DataTypes.STRING, // Cargo que ocupa
  },
  departmentName: {
    type: DataTypes.STRING, // Departamento al que pertenece
  },
  hireDate: {
    type: DataTypes.DATEONLY, // Fecha de ingreso a la empresa
  },
  monthlySalary: {
    type: DataTypes.DECIMAL(10, 2), // Salario mensual declarado
  },
  message: {
    type: DataTypes.TEXT, // Mensaje opcional del empleado
  },
  
  // Estado de la solicitud
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected'),
    defaultValue: 'pending',
  },
  
  // Respuesta de la empresa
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
  rejectionReason: {
    type: DataTypes.TEXT,
  },
  
  // Datos creados al aprobar
  createdEmployeeId: {
    type: DataTypes.UUID, // ID del empleado creado tras aprobación
    references: {
      model: 'employees',
      key: 'id',
    },
  },
  
  // Metadatos
  requestDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'employee_company_requests',
  timestamps: true,
});

module.exports = EmployeeCompanyRequest;
