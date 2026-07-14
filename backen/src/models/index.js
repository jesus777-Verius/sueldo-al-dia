const sequelize = require('../config/db');
const User = require('./User');
const Company = require('./Company');
const Employee = require('./Employee');
const Department = require('./Department');
const Transaction = require('./Transaction');
const GuaranteeFund = require('./GuaranteeFund');
const FundMovement = require('./FundMovement');
const Notification = require('./Notification');
const Ticket = require('./Ticket');
const TicketMessage = require('./TicketMessage');
const AuditLog = require('./AuditLog');
const PaymentMethod = require('./PaymentMethod');
const Integration = require('./Integration');
const SyncLog = require('./SyncLog');
const Webhook = require('./Webhook');
const PlatformConfig = require('./PlatformConfig');
const DeductionReport = require('./DeductionReport');
const EmployeeKYC = require('./EmployeeKYC');
const CompanyKYC = require('./CompanyKYC');
const EmployeeCompanyRequest = require('./EmployeeCompanyRequest');

// Company - User
Company.hasMany(User, { foreignKey: 'companyId' });
User.belongsTo(Company, { foreignKey: 'companyId' });

// Company - Department
Company.hasMany(Department, { foreignKey: 'companyId' });
Department.belongsTo(Company, { foreignKey: 'companyId' });

// Company - Employee
Company.hasMany(Employee, { foreignKey: 'companyId' });
Employee.belongsTo(Company, { foreignKey: 'companyId' });

// User - Employee (cuenta de acceso del empleado)
User.hasOne(Employee, { foreignKey: 'userId' });
Employee.belongsTo(User, { foreignKey: 'userId' });

// Department - Employee
Department.hasMany(Employee, { foreignKey: 'deptId' });
Employee.belongsTo(Department, { foreignKey: 'deptId' });

// Company - Transaction
Company.hasMany(Transaction, { foreignKey: 'companyId' });
Transaction.belongsTo(Company, { foreignKey: 'companyId' });

// Employee - Transaction
Employee.hasMany(Transaction, { foreignKey: 'employeeId' });
Transaction.belongsTo(Employee, { foreignKey: 'employeeId' });

// User - Transaction (operador que procesó la transacción)
User.hasMany(Transaction, { foreignKey: 'operatorId', as: 'ProcessedTransactions' });
Transaction.belongsTo(User, { foreignKey: 'operatorId', as: 'Operator' });

// Company - GuaranteeFund
Company.hasOne(GuaranteeFund, { foreignKey: 'companyId' });
GuaranteeFund.belongsTo(Company, { foreignKey: 'companyId' });

// GuaranteeFund - FundMovement
GuaranteeFund.hasMany(FundMovement, { foreignKey: 'fundId' });
FundMovement.belongsTo(GuaranteeFund, { foreignKey: 'fundId' });

// Company - Notification
Company.hasMany(Notification, { foreignKey: 'companyId' });
Notification.belongsTo(Company, { foreignKey: 'companyId' });

// Company - Ticket
Company.hasMany(Ticket, { foreignKey: 'companyId' });
Ticket.belongsTo(Company, { foreignKey: 'companyId' });

// Ticket - TicketMessage
Ticket.hasMany(TicketMessage, { foreignKey: 'ticketId' });
TicketMessage.belongsTo(Ticket, { foreignKey: 'ticketId' });

// Company - AuditLog
Company.hasMany(AuditLog, { foreignKey: 'companyId' });
AuditLog.belongsTo(Company, { foreignKey: 'companyId' });

// User - AuditLog (autor de la acción)
User.hasMany(AuditLog, { foreignKey: 'userId' });
AuditLog.belongsTo(User, { foreignKey: 'userId' });

// Company - PaymentMethod
Company.hasMany(PaymentMethod, { foreignKey: 'companyId' });
PaymentMethod.belongsTo(Company, { foreignKey: 'companyId' });

// Company - Integration
Company.hasOne(Integration, { foreignKey: 'companyId' });
Integration.belongsTo(Company, { foreignKey: 'companyId' });

// Integration - SyncLog
Integration.hasMany(SyncLog, { foreignKey: 'integrationId' });
SyncLog.belongsTo(Integration, { foreignKey: 'integrationId' });

// Company - Webhook
Company.hasMany(Webhook, { foreignKey: 'companyId' });
Webhook.belongsTo(Company, { foreignKey: 'companyId' });

// Company - DeductionReport
Company.hasMany(DeductionReport, { foreignKey: 'companyId' });
DeductionReport.belongsTo(Company, { foreignKey: 'companyId' });

// User - EmployeeKYC
User.hasOne(EmployeeKYC, { foreignKey: 'userId' });
EmployeeKYC.belongsTo(User, { foreignKey: 'userId' });

// Company - CompanyKYC
Company.hasOne(CompanyKYC, { foreignKey: 'companyId' });
CompanyKYC.belongsTo(Company, { foreignKey: 'companyId' });

// User - EmployeeCompanyRequest
User.hasMany(EmployeeCompanyRequest, { foreignKey: 'employeeUserId', as: 'CompanyRequests' });
EmployeeCompanyRequest.belongsTo(User, { foreignKey: 'employeeUserId', as: 'EmployeeUser' });

// Company - EmployeeCompanyRequest
Company.hasMany(EmployeeCompanyRequest, { foreignKey: 'companyId' });
EmployeeCompanyRequest.belongsTo(Company, { foreignKey: 'companyId' });

// Employee - EmployeeCompanyRequest
Employee.hasOne(EmployeeCompanyRequest, { foreignKey: 'createdEmployeeId' });
EmployeeCompanyRequest.belongsTo(Employee, { foreignKey: 'createdEmployeeId', as: 'CreatedEmployee' });

module.exports = {
  sequelize,
  User,
  Company,
  Employee,
  Department,
  Transaction,
  GuaranteeFund,
  FundMovement,
  Notification,
  Ticket,
  TicketMessage,
  AuditLog,
  PaymentMethod,
  Integration,
  SyncLog,
  Webhook,
  PlatformConfig,
  DeductionReport,
  EmployeeKYC,
  CompanyKYC,
  EmployeeCompanyRequest,
};
