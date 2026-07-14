const { Router } = require('express');
const adminController = require('../controllers/adminController');
const companyController = require('../controllers/companyController');
const auditController = require('../controllers/auditController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

// Dashboard y analítica
router.get('/dashboard', authenticate, authorize('super_admin'), adminController.getDashboard);
router.get('/analytics', authenticate, authorize('super_admin'), adminController.getAnalytics);

// Transacciones
router.get('/transactions', authenticate, authorize('super_admin'), adminController.listTransactions);

// Empresas
router.get('/companies', authenticate, authorize('super_admin'), companyController.list);
router.get('/companies/advanced', authenticate, authorize('super_admin'), adminController.listCompaniesAdvanced);

// Operadores
router.get('/operators', authenticate, authorize('super_admin'), adminController.listOperators);
router.post('/operators', authenticate, authorize('super_admin'), adminController.createOperator);
router.patch('/operators/:id/status', authenticate, authorize('super_admin'), adminController.updateOperatorStatus);

// Configuración
router.get('/config', authenticate, authorize('super_admin'), adminController.getConfig);
router.put('/config', authenticate, authorize('super_admin'), adminController.updateConfig);

// Auditoría
router.get('/audit', authenticate, authorize('super_admin'), auditController.listGlobal);

// Usuarios y roles
router.get('/users', authenticate, authorize('super_admin'), adminController.listAllUsers);
router.patch('/users/:id', authenticate, authorize('super_admin'), adminController.updateUserRole);

// KYC
router.get('/kyc-stats', authenticate, authorize('super_admin'), adminController.getKYCStats);

// Reportes avanzados
router.get('/reports', authenticate, authorize('super_admin'), adminController.getAdvancedReports);

// 2. Tickets globales
router.get('/tickets', authenticate, authorize('super_admin'), adminController.listAllTickets);
router.get('/tickets/stats', authenticate, authorize('super_admin'), adminController.getTicketStats);
router.post('/tickets/:id/reply', authenticate, authorize('super_admin'), adminController.replyTicket);

// 3. Fondos de garantía globales
router.get('/funds', authenticate, authorize('super_admin'), adminController.getAllFunds);
router.get('/funds/stats', authenticate, authorize('super_admin'), adminController.getFundStats);

// 4. Empleados globales
router.get('/employees', authenticate, authorize('super_admin'), adminController.getAllEmployees);
router.get('/employees/stats', authenticate, authorize('super_admin'), adminController.getEmployeeStats);

// 5. Centro de notificaciones
router.get('/notifications', authenticate, authorize('super_admin'), adminController.getAllNotifications);
router.get('/notifications/stats', authenticate, authorize('super_admin'), adminController.getNotificationStats);

// 6. Seguridad
router.get('/security/stats', authenticate, authorize('super_admin'), adminController.getSecurityStats);

// 7. Métricas de negocio
router.get('/business-metrics', authenticate, authorize('super_admin'), adminController.getBusinessMetrics);

// 8. Integraciones globales
router.get('/integrations', authenticate, authorize('super_admin'), adminController.getAllIntegrations);
router.get('/integrations/stats', authenticate, authorize('super_admin'), adminController.getIntegrationStats);

// 9. Métodos de pago globales
router.get('/payment-methods', authenticate, authorize('super_admin'), adminController.getAllPaymentMethods);
router.get('/payment-methods/stats', authenticate, authorize('super_admin'), adminController.getPaymentMethodStats);

// 10. Departamentos globales
router.get('/departments', authenticate, authorize('super_admin'), adminController.getAllDepartments);
router.get('/departments/stats', authenticate, authorize('super_admin'), adminController.getDepartmentStats);

// 11. Conciliación
router.get('/reconciliation', authenticate, authorize('super_admin'), adminController.getReconciliation);
router.patch('/reconciliation/:id', authenticate, authorize('super_admin'), adminController.updateReconciliation);

// 12. Solicitudes de demo
router.get('/demo-requests', authenticate, authorize('super_admin'), adminController.getDemoRequests);
router.patch('/demo-requests/:id', authenticate, authorize('super_admin'), adminController.updateDemoRequest);

// P1: Employee CRUD global
router.post('/employees', authenticate, authorize('super_admin'), adminController.createEmployee);
router.put('/employees/:id', authenticate, authorize('super_admin'), adminController.updateEmployee);
router.get('/employees/:id/history', authenticate, authorize('super_admin'), adminController.getEmployeeHistory);

// P1: Transaction intervention
router.post('/transactions/:id/pay', authenticate, authorize('super_admin'), adminController.payTransaction);
router.post('/transactions/:id/reject', authenticate, authorize('super_admin'), adminController.rejectTransaction);

// P1: Password reset
router.post('/users/:id/reset-password', authenticate, authorize('super_admin'), adminController.resetUserPassword);

// P1: Vinculacion requests
router.get('/vinculacion', authenticate, authorize('super_admin'), adminController.getVinculacionRequests);
router.patch('/vinculacion/:id', authenticate, authorize('super_admin'), adminController.reviewVinculacionRequest);

// P2: User detail
router.get('/users/:id/detail', authenticate, authorize('super_admin'), adminController.getUserDetail);

// P2: Security actions
router.post('/users/:id/suspend', authenticate, authorize('super_admin'), adminController.suspendUser);
router.post('/users/:id/activate', authenticate, authorize('super_admin'), adminController.activateUser);
router.post('/users/:id/disable-2fa', authenticate, authorize('super_admin'), adminController.forceDisable2FA);

// P2: Security policies
router.get('/security/policies', authenticate, authorize('super_admin'), adminController.getSecurityPolicies);
router.put('/security/policies', authenticate, authorize('super_admin'), adminController.updateSecurityPolicies);

// P2: Biometric monitoring
router.get('/biometric/stats', authenticate, authorize('super_admin'), adminController.getBiometricStats);
router.post('/biometric/:id/remove', authenticate, authorize('super_admin'), adminController.removeBiometric);

// P2: Announcements
router.post('/broadcast', authenticate, authorize('super_admin'), adminController.sendBroadcast);

// P2: Fortnight management
router.get('/fortnight', authenticate, authorize('super_admin'), adminController.getFortnightSummary);

// P3: System health
router.get('/health', authenticate, authorize('super_admin'), adminController.getSystemHealth);

// P3: Feature flags
router.get('/feature-flags', authenticate, authorize('super_admin'), adminController.getFeatureFlags);
router.put('/feature-flags', authenticate, authorize('super_admin'), adminController.updateFeatureFlags);

// P3: Impersonation
router.post('/impersonate/:id', authenticate, authorize('super_admin'), adminController.impersonateUser);

// P3: Bulk export
router.get('/export', authenticate, authorize('super_admin'), adminController.exportAllData);

// P3: Webhooks global
router.get('/webhooks', authenticate, authorize('super_admin'), adminController.getAllWebhooks);

// P3: Deduction reports
router.get('/deductions', authenticate, authorize('super_admin'), adminController.getDeductionReports);

module.exports = router;
