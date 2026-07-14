const { Router } = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

const router = Router();

router.post('/login', authController.login);
router.post('/login/2fa', authController.login2FA);
router.post('/register', authController.register);
router.get('/profile', authenticate, authController.profile);
router.put('/profile', authenticate, authController.updateProfile);
router.post('/fix-my-employee', authenticate, authController.fixMyEmployee);
router.put('/change-password', authenticate, authController.changePassword);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);
router.post('/2fa/setup', authenticate, authController.setup2FA);
router.post('/2fa/verify', authenticate, authController.verify2FA);
router.post('/2fa/disable', authenticate, authController.disable2FA);

module.exports = router;
