const { Router } = require('express');
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

const router = Router();

// Rutas para empresas
router.get('/:companyId/notifications', authenticate, notificationController.list);
router.patch('/:companyId/notifications/:id/read', authenticate, notificationController.markRead);
router.patch('/:companyId/notifications/read-all', authenticate, notificationController.markAllRead);
router.delete('/:companyId/notifications/:id', authenticate, notificationController.remove);

// Rutas para empleados (mis notificaciones)
router.get('/my-notifications', authenticate, notificationController.getMyNotifications);
router.patch('/:id/read', authenticate, notificationController.markMyNotificationAsRead);
router.post('/mark-all-read', authenticate, notificationController.markAllMyNotificationsAsRead);

module.exports = router;