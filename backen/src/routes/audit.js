const { Router } = require('express');
const auditController = require('../controllers/auditController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/admin', authenticate, authorize('super_admin'), auditController.listGlobal);
router.get('/:companyId/audit', authenticate, auditController.listByCompany);

module.exports = router;
