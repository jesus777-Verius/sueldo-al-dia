const { Router } = require('express');
const transactionController = require('../controllers/transactionController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/', authenticate, authorize('super_admin', 'operador', 'empresa_admin'), transactionController.listAll);
router.get('/pending', authenticate, authorize('operador'), transactionController.getPending);
router.post('/', authenticate, transactionController.create);
router.patch('/:id/pay', authenticate, authorize('operador', 'empresa_admin', 'empresa_rrhh'), transactionController.pay);
router.patch('/:id/reject', authenticate, authorize('operador', 'empresa_admin', 'empresa_rrhh'), transactionController.reject);
router.get('/statistics', authenticate, authorize('super_admin', 'empresa_admin', 'operador'), transactionController.getStatistics);

module.exports = router;
