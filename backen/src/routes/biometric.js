const express = require('express');
const router = express.Router();
const biometricController = require('../controllers/biometricController');
const { authenticate } = require('../middleware/auth');

// Obtener desafío para registro (requiere autenticación)
router.get('/challenge', authenticate, biometricController.getRegistrationChallenge);

// Registrar credencial biométrica (requiere autenticación)
router.post('/register', authenticate, biometricController.registerCredential);

// Verificar credencial biométrica (inicio de sesión, NO requiere auth)
router.post('/verify', biometricController.verifyCredential);

// Eliminar credencial biométrica
router.delete('/remove', authenticate, biometricController.removeCredential);

module.exports = router;
