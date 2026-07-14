const express = require('express');
const router = express.Router();
const kycController = require('../controllers/kycController');
const { authenticate, authorize } = require('../middleware/auth');

// ========== EMPLOYEE KYC ==========
// Empleados
router.post('/employee', authenticate, authorize('empleado'), kycController.submitEmployeeKYC);
router.get('/employee', authenticate, authorize('empleado'), kycController.getEmployeeKYC);

// Admin/Operador
router.get('/pending', authenticate, authorize('super_admin', 'operador'), kycController.listPendingKYCs);
router.patch('/employee/:id/approve', authenticate, authorize('super_admin', 'operador'), kycController.approveEmployeeKYC);
router.patch('/employee/:id/reject', authenticate, authorize('super_admin', 'operador'), kycController.rejectEmployeeKYC);

// ========== COMPANY KYC ==========
// Empresas
router.post('/company', authenticate, authorize('empresa_admin'), kycController.submitCompanyKYC);
router.get('/company', authenticate, authorize('empresa_admin', 'empresa_rrhh', 'empresa_viewer'), kycController.getCompanyKYC);
router.get('/company/:companyId', authenticate, authorize('super_admin', 'operador'), kycController.getCompanyKYC);

// Admin
router.patch('/company/:id/approve', authenticate, authorize('super_admin'), kycController.approveCompanyKYC);
router.patch('/company/:id/reject', authenticate, authorize('super_admin'), kycController.rejectCompanyKYC);

module.exports = router;
