const { Router } = require('express');
const ticketController = require('../controllers/ticketController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.get('/pending', authenticate, authorize('operador'), ticketController.listPending);
router.post('/platform', authenticate, authorize('empleado'), ticketController.createPlatformTicket);
router.get('/:id', authenticate, ticketController.getById);
router.post('/:id/messages', authenticate, ticketController.addMessage);
router.patch('/:id/status', authenticate, authorize('operador'), ticketController.updateStatus);
router.get('/:companyId/tickets', authenticate, ticketController.listByCompany);
router.post('/:companyId/tickets', authenticate, ticketController.create);

module.exports = router;
