const express = require('express');
const router = express.Router();
const employeeRequestController = require('../controllers/employeeRequestController');
const { authenticate, authorize } = require('../middleware/auth');

// Buscar empresas (empleados)
router.get('/companies/search', authenticate, authorize('empleado'), employeeRequestController.searchCompanies);

// Enviar solicitud de vinculación (empleados)
router.post('/request', authenticate, authorize('empleado'), employeeRequestController.sendRequest);

// Ver mis solicitudes (empleados)
router.get('/my-requests', authenticate, authorize('empleado'), employeeRequestController.getMyRequests);

// Listar solicitudes de la empresa (empresa_admin, empresa_rrhh)
router.get('/company-requests', authenticate, authorize('empresa_admin', 'empresa_rrhh'), employeeRequestController.getCompanyRequests);

// Aprobar solicitud (empresa_admin, empresa_rrhh)
router.post('/request/:id/approve', authenticate, authorize('empresa_admin', 'empresa_rrhh'), employeeRequestController.approveRequest);

// Rechazar solicitud (empresa_admin, empresa_rrhh)
router.post('/request/:id/reject', authenticate, authorize('empresa_admin', 'empresa_rrhh'), employeeRequestController.rejectRequest);

module.exports = router;
