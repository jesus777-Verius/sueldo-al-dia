const { Router } = require('express');
const employeePortalController = require('../controllers/employeePortalController');
const ticketController = require('../controllers/ticketController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

// Rutas del portal del empleado (acceso directo sin companyId)
router.get('/profile', authenticate, authorize('empleado'), employeePortalController.getProfile);
router.get('/available-balance', authenticate, authorize('empleado'), employeePortalController.getAvailableBalance);
router.post('/withdraw-request', authenticate, authorize('empleado'), employeePortalController.requestWithdraw);
router.get('/history', authenticate, authorize('empleado'), employeePortalController.getHistory);

// Rutas directas para empleados (sin necesitar companyId en la URL)
router.get('/search-companies', authenticate, authorize('empleado'), employeePortalController.searchCompanies);
router.get('/:employeeId', authenticate, authorize('empleado'), employeePortalController.getEmployeeById);
router.patch('/:employeeId', authenticate, authorize('empleado'), employeePortalController.updateEmployee);
router.get('/:employeeId/transactions', authenticate, authorize('empleado'), employeePortalController.getTransactions);

// Rutas de tickets para empleados
router.get('/my-tickets', authenticate, authorize('empleado'), ticketController.getMyTickets);

module.exports = router;
