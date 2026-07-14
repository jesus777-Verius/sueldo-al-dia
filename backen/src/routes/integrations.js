const { Router } = require('express');
const integrationController = require('../controllers/integrationController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/:companyId/integrations', authenticate, integrationController.getIntegration);
router.put('/:companyId/integrations/b2b', authenticate, authorize('empresa_admin'), integrationController.updateIntegration);
router.post('/:companyId/integrations/b2b/sync', authenticate, authorize('empresa_admin'), integrationController.sync);
router.post('/:companyId/integrations/b2b/test', authenticate, authorize('empresa_admin'), integrationController.testConnection);
router.delete('/:companyId/integrations/b2b/disconnect', authenticate, authorize('empresa_admin'), integrationController.disconnect);
router.get('/:companyId/integrations/webhooks', authenticate, integrationController.getWebhooks);
router.post('/:companyId/integrations/webhooks', authenticate, authorize('empresa_admin'), integrationController.createWebhook);
router.delete('/:companyId/integrations/webhooks/:id', authenticate, authorize('empresa_admin'), integrationController.deleteWebhook);
router.patch('/:companyId/integrations/webhooks/:id/toggle', authenticate, authorize('empresa_admin'), integrationController.toggleWebhook);
router.get('/:companyId/integrations/sync-logs', authenticate, integrationController.getSyncLogs);
router.put('/:companyId/integrations/preferences', authenticate, authorize('empresa_admin'), integrationController.updatePreferences);

module.exports = router;
