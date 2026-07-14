const express = require('express');
const router = express.Router();
const securityController = require('../controllers/securityController');
const { authenticate } = require('../middleware/auth');

// Todas las rutas requieren autenticación
router.use(authenticate);

// Obtener configuración de seguridad
router.get('/settings', securityController.getSecuritySettings);

// Cambiar contraseña
router.post('/change-password', securityController.changePassword);

// 2FA
router.post('/2fa/generate', securityController.generate2FASecret);
router.post('/2fa/enable', securityController.enable2FA);
router.post('/2fa/disable', securityController.disable2FA);

// Biometría
router.post('/biometric', securityController.toggleBiometric);

// Notificaciones
router.post('/notifications', securityController.updateNotificationSettings);

module.exports = router;
