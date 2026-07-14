const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const otplib = require('otplib');
const QRCode = require('qrcode');
const { User, Company, AuditLog } = require('../models');
const { jwtSecret, jwtExpiresIn } = require('../config/auth');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, companyId: user.companyId },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );
};

const sanitizeUser = (user) => {
  const data = user.toJSON();
  delete data.password;
  delete data.twoFactorSecret;
  delete data.resetToken;
  delete data.resetTokenExpiry;
  return data;
};

const finishLogin = async (user, req, res) => {
  await user.update({ lastAccess: new Date() });

  await AuditLog.create({
    userId: user.id,
    userRole: user.role,
    action: 'Inicio de sesión',
    detail: `Usuario ${user.email} inició sesión`,
    type: 'auth',
    ip: req.ip,
  });

  const token = generateToken(user);
  res.json({ token, user: sanitizeUser(user) });
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    if (user.status !== 'activo') {
      return res.status(401).json({ error: 'Usuario suspendido o inactivo' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // Si el usuario tiene 2FA activo, exigir el código antes de emitir el token real
    if (user.twoFactorEnabled) {
      const tempToken = jwt.sign({ id: user.id, twofa: true }, jwtSecret, { expiresIn: '5m' });
      return res.json({ requires2FA: true, tempToken });
    }

    await finishLogin(user, req, res);
  } catch (err) {
    next(err);
  }
};

// Paso 2 del login cuando el usuario tiene 2FA activo
exports.login2FA = async (req, res, next) => {
  try {
    const { tempToken, code } = req.body;
    if (!tempToken || !code) {
      return res.status(400).json({ error: 'Token temporal y código son requeridos' });
    }

    let payload;
    try {
      payload = jwt.verify(tempToken, jwtSecret);
    } catch {
      return res.status(401).json({ error: 'Sesión de verificación expirada, inicia sesión de nuevo' });
    }
    if (!payload.twofa) {
      return res.status(401).json({ error: 'Token inválido' });
    }

    const user = await User.findByPk(payload.id);
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(401).json({ error: 'Usuario inválido' });
    }

    const result = await otplib.verify({ token: String(code).trim(), secret: user.twoFactorSecret });
    if (!result.valid) {
      return res.status(401).json({ error: 'Código de verificación incorrecto' });
    }

    await finishLogin(user, req, res);
  } catch (err) {
    next(err);
  }
};

// Cambio de contraseña (usuario autenticado)
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Contraseña actual y nueva son requeridas' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' });
    }

    const user = await User.findByPk(req.user.id);
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'La contraseña actual es incorrecta' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await user.update({ password: hashed });

    await AuditLog.create({
      companyId: user.companyId,
      userId: user.id,
      userRole: user.role,
      action: 'Cambio de contraseña',
      detail: `Usuario ${user.email} cambió su contraseña`,
      type: 'auth',
      ip: req.ip,
    });

    res.json({ message: 'Contraseña actualizada correctamente' });
  } catch (err) {
    next(err);
  }
};

// Solicitud de recuperación de contraseña
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email requerido' });

    const user = await User.findOne({ where: { email } });
    // Respuesta genérica para no revelar si el correo existe
    const genericMsg = 'Si el correo existe, recibirás instrucciones para restablecer tu contraseña.';
    if (!user) return res.json({ message: genericMsg });

    const token = crypto.randomBytes(24).toString('hex');
    await user.update({
      resetToken: token,
      resetTokenExpiry: new Date(Date.now() + 60 * 60 * 1000), // 1 hora
    });

    // NOTA: sin servicio de email configurado se devuelve el token para el flujo demo.
    res.json({ message: genericMsg, resetToken: token });
  } catch (err) {
    next(err);
  }
};

// Restablecer contraseña con token de recuperación
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token y nueva contraseña son requeridos' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' });
    }

    const user = await User.findOne({ where: { resetToken: token } });
    if (!user || !user.resetTokenExpiry || new Date(user.resetTokenExpiry) < new Date()) {
      return res.status(400).json({ error: 'Token inválido o expirado' });
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await user.update({ password: hashed, resetToken: null, resetTokenExpiry: null });

    await AuditLog.create({
      companyId: user.companyId,
      userId: user.id,
      userRole: user.role,
      action: 'Restablecimiento de contraseña',
      detail: `Usuario ${user.email} restableció su contraseña`,
      type: 'auth',
    });

    res.json({ message: 'Contraseña restablecida correctamente' });
  } catch (err) {
    next(err);
  }
};

// Genera el secreto 2FA y devuelve QR para escanear con Google Authenticator
exports.setup2FA = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    const secret = otplib.generateSecret();
    const otpauth = otplib.generateURI({ secret, issuer: 'SueldoAlDia', label: user.email });
    const qr = await QRCode.toDataURL(otpauth);

    // Guardamos el secreto pero NO activamos hasta verificar el primer código
    await user.update({ twoFactorSecret: secret, twoFactorEnabled: false });

    res.json({ secret, otpauth, qr });
  } catch (err) {
    next(err);
  }
};

// Verifica el primer código y activa 2FA
exports.verify2FA = async (req, res, next) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Código requerido' });

    const user = await User.findByPk(req.user.id);
    if (!user.twoFactorSecret) {
      return res.status(400).json({ error: 'Primero genera el código QR de configuración' });
    }

    const result = await otplib.verify({ token: String(code).trim(), secret: user.twoFactorSecret });
    if (!result.valid) {
      return res.status(400).json({ error: 'Código incorrecto, intenta de nuevo' });
    }

    await user.update({ twoFactorEnabled: true });

    await AuditLog.create({
      companyId: user.companyId,
      userId: user.id,
      userRole: user.role,
      action: 'Activación de 2FA',
      detail: `Usuario ${user.email} activó la verificación en dos pasos`,
      type: 'auth',
    });

    res.json({ message: 'Verificación en dos pasos activada', twoFactorEnabled: true });
  } catch (err) {
    next(err);
  }
};

// Desactiva 2FA (requiere contraseña)
exports.disable2FA = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password) return res.status(400).json({ error: 'Contraseña requerida' });

    const user = await User.findByPk(req.user.id);
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Contraseña incorrecta' });

    await user.update({ twoFactorEnabled: false, twoFactorSecret: null });

    await AuditLog.create({
      companyId: user.companyId,
      userId: user.id,
      userRole: user.role,
      action: 'Desactivación de 2FA',
      detail: `Usuario ${user.email} desactivó la verificación en dos pasos`,
      type: 'auth',
    });

    res.json({ message: 'Verificación en dos pasos desactivada', twoFactorEnabled: false });
  } catch (err) {
    next(err);
  }
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, companyName, rif, phone, ci } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Nombre, email y contraseña son requeridos' });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'El email ya está registrado' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let company = null;
    if (companyName && rif) {
      company = await Company.create({
        businessName: companyName,
        commercialName: companyName,
        rif,
        phone,
        status: 'pendiente',
      });
    }

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: company ? 'empresa_admin' : 'empleado',
      companyId: company ? company.id : null,
      ci: ci || null,
      phone: phone || null,
    });

    // Si es empleado, crear automáticamente el registro en la tabla Employees
    if (!company) {
      const { Employee } = require('../models');
      const employee = await Employee.create({
        name: name,
        ci: ci || null,
        phone: phone || null,
        email: email,
        hireDate: new Date(),
        status: 'pendiente', // Pendiente hasta que se vincule a una empresa
        salary: 0,
        daysWorked: 0,
        limitPct: 40,
      });

      // Actualizar el usuario con el employeeId
      await user.update({ employeeId: employee.id });
    }

    const token = generateToken(user);
    
    // Recargar el usuario con el employeeId actualizado
    const updatedUser = await User.findByPk(user.id);
    
    res.status(201).json({ token, user: sanitizeUser(updatedUser) });
  } catch (err) {
    next(err);
  }
};

exports.profile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password', 'twoFactorSecret', 'resetToken', 'resetTokenExpiry'] },
      include: [{ model: Company }],
    });
    res.json(user);
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findByPk(req.user.id);
    await user.update({ name, phone });
    res.json(sanitizeUser(user));
  } catch (err) {
    next(err);
  }
};

// Endpoint temporal para arreglar empleados existentes sin employeeId
exports.fixMyEmployee = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id);
    
    if (user.role !== 'empleado') {
      return res.status(400).json({ error: 'Solo disponible para empleados' });
    }

    if (user.employeeId) {
      return res.json({ message: 'Ya tienes un registro de empleado', employeeId: user.employeeId });
    }

    const { Employee } = require('../models');
    
    // Crear registro de empleado
    const employee = await Employee.create({
      name: user.name,
      ci: user.ci || null,
      phone: user.phone || null,
      email: user.email,
      hireDate: new Date(),
      status: 'pendiente',
      salary: 0,
      daysWorked: 0,
      limitPct: 40,
    });

    // Actualizar usuario con employeeId
    await user.update({ employeeId: employee.id });

    res.json({ 
      message: 'Registro de empleado creado exitosamente', 
      employeeId: employee.id,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
};
