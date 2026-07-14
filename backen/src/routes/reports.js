const { Router } = require('express');
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.get('/:companyId/reports', authenticate, reportController.getReports);
router.get('/:companyId/reports/analytics', authenticate, reportController.getAnalytics);
router.post('/:companyId/reports/generate', authenticate, reportController.generateReport);

module.exports = router;
