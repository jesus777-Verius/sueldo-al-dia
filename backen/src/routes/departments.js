const { Router } = require('express');
const departmentController = require('../controllers/departmentController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/:companyId/departments', authenticate, departmentController.list);
router.post('/:companyId/departments', authenticate, authorize('empresa_admin'), departmentController.create);
router.get('/:companyId/departments/:id', authenticate, departmentController.getById);
router.put('/:companyId/departments/:id', authenticate, authorize('empresa_admin'), departmentController.update);
router.delete('/:companyId/departments/:id', authenticate, authorize('empresa_admin'), departmentController.remove);

module.exports = router;
