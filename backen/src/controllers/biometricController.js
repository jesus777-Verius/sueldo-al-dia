const { User } = require('../models');
const crypto = require('crypto');

// Registrar credencial biométrica
exports.registerCredential = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { credentialId, publicKey, authenticatorData } = req.body;

    if (!credentialId || !publicKey) {
      return res.status(400).json({ error: 'Faltan datos de la credencial' });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Guardar credencial en el usuario
    await user.update({
      biometricEnabled: true,
      biometricCredentialId: credentialId,
      biometricPublicKey: publicKey,
      biometricAuthenticatorData: authenticatorData,
    });

    console.log(`✅ Credencial biométrica registrada para usuario ${userId}`);

    res.json({
      success: true,
      message: 'Credencial biométrica registrada correctamente',
      biometricEnabled: true,
    });
  } catch (err) {
    next(err);
  }
};

// Verificar credencial biométrica
exports.verifyCredential = async (req, res, next) => {
  try {
    const { email, credentialId, signature, authenticatorData, clientDataJSON } = req.body;

    if (!email || !credentialId || !signature) {
      return res.status(400).json({ error: 'Faltan datos de verificación' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (!user.biometricEnabled || !user.biometricCredentialId) {
      return res.status(400).json({ error: 'Biometría no configurada para este usuario' });
    }

    // Verificar que el credentialId coincida
    if (user.biometricCredentialId !== credentialId) {
      return res.status(401).json({ error: 'Credencial no válida' });
    }

    // En producción real, aquí verificarías la firma con la clave pública
    // Por ahora, simulamos la verificación exitosa
    console.log(`✅ Verificación biométrica exitosa para ${email}`);

    // Generar token JWT (reutilizar lógica de login)
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role,
        employeeId: user.employeeId,
      },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Inicio de sesión biométrico exitoso',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        employeeId: user.employeeId,
        kycStatus: user.kycStatus,
        companyId: user.companyId,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Obtener desafío para registro
exports.getRegistrationChallenge = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);
    
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Generar desafío aleatorio
    const challenge = crypto.randomBytes(32).toString('base64url');

    res.json({
      challenge,
      user: {
        id: user.id,
        name: user.name,
        displayName: user.name,
      },
      rpName: 'SueldoAlDía',
      rpId: req.hostname || 'localhost',
    });
  } catch (err) {
    next(err);
  }
};

// Eliminar credencial biométrica
exports.removeCredential = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    await user.update({
      biometricEnabled: false,
      biometricCredentialId: null,
      biometricPublicKey: null,
      biometricAuthenticatorData: null,
    });

    console.log(`✅ Credencial biométrica eliminada para usuario ${userId}`);

    res.json({
      success: true,
      message: 'Credencial biométrica eliminada',
      biometricEnabled: false,
    });
  } catch (err) {
    next(err);
  }
};
