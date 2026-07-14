const { Router } = require('express');
const companyController = require('../controllers/companyController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/', authenticate, authorize('super_admin'), companyController.list);
router.post('/', authenticate, authorize('super_admin'), companyController.create);
router.get('/me', authenticate, authorize('empresa_admin', 'empresa_rrhh'), companyController.getMyProfile);
router.put('/me', authenticate, authorize('empresa_admin'), companyController.updateMyProfile);
router.get('/:id', authenticate, companyController.getById);
router.put('/:id', authenticate, authorize('super_admin', 'empresa_admin'), companyController.update);
router.patch('/:id/status', authenticate, authorize('super_admin'), companyController.updateStatus);

module.exports = router;
