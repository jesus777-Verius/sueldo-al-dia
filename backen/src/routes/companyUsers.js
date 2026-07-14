const { Router } = require('express');
const companyUserController = require('../controllers/companyUserController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/:companyId/users', authenticate, companyUserController.list);
router.post('/:companyId/users/invite', authenticate, authorize('empresa_admin'), companyUserController.invite);
router.patch('/:companyId/users/:id/status', authenticate, authorize('empresa_admin'), companyUserController.updateStatus);
router.put('/:companyId/users/:id', authenticate, authorize('empresa_admin'), companyUserController.update);

module.exports = router;
