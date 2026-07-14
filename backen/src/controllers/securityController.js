const { User } = require('../models');
const bcrypt = require('bcryptjs');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

// ==================== CAMBIAR CONTRASEÑA ====================
exports.changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    // Validaciones
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' });
    }

    // Obtener usuario
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Verificar contraseña actual
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Contraseña actual incorrecta' });
    }

    // No permitir la misma contraseña
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ error: 'La nueva contraseña debe ser diferente a la actual' });
    }

    // Hash nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Actualizar
    await user.update({ password: hashedPassword });

    res.json({ message: 'Contraseña actualizada exitosamente' });
  } catch (err) {
    next(err);
  }
};

// ==================== 2FA ====================
// Generar secret para 2FA
exports.generate2FASecret = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Generar secret
    const secret = speakeasy.generateSecret({
      name: `SueldoAlDía (${user.email})`,
      issuer: 'SueldoAlDía',
    });

    // Guardar secret temporalmente (no activar aún)
    await user.update({ twoFactorSecret: secret.base32 });

    // Generar QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
      message: 'Escanea el código QR con tu aplicación de autenticación (Google Authenticator, Authy, etc.)',
    });
  } catch (err) {
    next(err);
  }
};

// Activar/verificar 2FA
exports.enable2FA = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token requerido' });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (!user.twoFactorSecret) {
      return res.status(400).json({ error: 'Primero debes generar el código QR' });
    }

    // Verificar token
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: token,
      window: 2,
    });

    if (!verified) {
      return res.status(401).json({ error: 'Código de verificación inválido' });
    }

    // Activar 2FA
    await user.update({ twoFactorEnabled: true });

    res.json({ 
      message: '2FA activado exitosamente',
      twoFactorEnabled: true,
    });
  } catch (err) {
    next(err);
  }
};

// Desactivar 2FA
exports.disable2FA = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { token } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (!user.twoFactorEnabled) {
      return res.status(400).json({ error: '2FA no está activado' });
    }

    // Verificar token antes de desactivar
    if (token) {
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: token,
        window: 2,
      });

      if (!verified) {
        return res.status(401).json({ error: 'Código de verificación inválido' });
      }
    }

    // Desactivar 2FA
    await user.update({ 
      twoFactorEnabled: false,
      twoFactorSecret: null,
    });

    res.json({ 
      message: '2FA desactivado exitosamente',
      twoFactorEnabled: false,
    });
  } catch (err) {
    next(err);
  }
};

// ==================== BIOMETRÍA ====================
exports.toggleBiometric = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ error: 'Campo "enabled" debe ser booleano' });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    await user.update({ biometricEnabled: enabled });

    res.json({ 
      message: `Biometría ${enabled ? 'activada' : 'desactivada'} exitosamente`,
      biometricEnabled: enabled,
    });
  } catch (err) {
    next(err);
  }
};

// ==================== NOTIFICACIONES ====================
exports.updateNotificationSettings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { emailNotifications, pushNotifications } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const updates = {};
    if (typeof emailNotifications === 'boolean') {
      updates.emailNotifications = emailNotifications;
    }
    if (typeof pushNotifications === 'boolean') {
      updates.pushNotifications = pushNotifications;
    }

    await user.update(updates);

    res.json({ 
      message: 'Configuración de notificaciones actualizada',
      emailNotifications: user.emailNotifications,
      pushNotifications: user.pushNotifications,
    });
  } catch (err) {
    next(err);
  }
};

// ==================== OBTENER CONFIGURACIÓN ====================
exports.getSecuritySettings = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await User.findByPk(userId, {
      attributes: [
        'twoFactorEnabled',
        'biometricEnabled',
        'emailNotifications',
        'pushNotifications',
      ],
    });

    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      twoFactorEnabled: user.twoFactorEnabled || false,
      biometricEnabled: user.biometricEnabled || false,
      emailNotifications: user.emailNotifications !== false, // default true
      pushNotifications: user.pushNotifications !== false, // default true
    });
  } catch (err) {
    next(err);
  }
};
