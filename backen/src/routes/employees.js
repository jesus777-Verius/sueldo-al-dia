const { Router } = require('express');
const employeeController = require('../controllers/employeeController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/:companyId/employees', authenticate, employeeController.list);
router.post('/:companyId/employees', authenticate, authorize('empresa_admin', 'empresa_rrhh'), employeeController.create);
router.post('/:companyId/employees/bulk', authenticate, authorize('empresa_admin', 'empresa_rrhh'), employeeController.bulkCreate);
router.get('/:companyId/employees/:id', authenticate, employeeController.getById);
router.put('/:companyId/employees/:id', authenticate, authorize('empresa_admin', 'empresa_rrhh'), employeeController.update);
router.patch('/:companyId/employees/:id/status', authenticate, authorize('empresa_admin', 'empresa_rrhh'), employeeController.updateStatus);
router.get('/:companyId/employees/:id/history', authenticate, employeeController.getHistory);
router.get('/:companyId/employees/:id/calculate', authenticate, employeeController.calculateAvailable);

module.exports = router;
