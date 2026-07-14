const { Router } = require('express');
const paymentMethodController = require('../controllers/paymentMethodController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/:companyId/payment-methods', authenticate, paymentMethodController.list);
router.post('/:companyId/payment-methods', authenticate, authorize('empresa_admin'), paymentMethodController.create);
router.post('/:companyId/payment-methods/:id/verify', authenticate, authorize('empresa_admin'), paymentMethodController.verify);
router.delete('/:companyId/payment-methods/:id', authenticate, authorize('empresa_admin'), paymentMethodController.remove);

module.exports = router;
