const { Router } = require('express');
const fundController = require('../controllers/fundController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/:companyId/fund', authenticate, fundController.getFund);
router.post('/:companyId/fund/deposit', authenticate, authorize('empresa_admin'), fundController.deposit);
router.get('/:companyId/fund/movements', authenticate, fundController.getMovements);

module.exports = router;
