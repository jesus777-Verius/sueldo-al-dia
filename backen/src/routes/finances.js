const { Router } = require('express');
const financeController = require('../controllers/financeController');
const transactionController = require('../controllers/transactionController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

// Transacciones con alcance de empresa (montado en /api/companies)
router.get('/:companyId/transactions', authenticate, transactionController.list);
router.get('/:companyId/transactions/summary', authenticate, transactionController.getSummary);

router.get('/:companyId/finances/account-statement', authenticate, financeController.getAccountStatement);
router.get('/:companyId/finances/deductions', authenticate, financeController.getDeductions);
router.get('/:companyId/finances/transactions', authenticate, financeController.getTransactions);
router.post('/:companyId/finances/reports/generate', authenticate, authorize('empresa_admin'), financeController.generateReport);
router.post('/:companyId/finances/close-fortnight', authenticate, authorize('empresa_admin'), financeController.closeFortnight);

module.exports = router;
