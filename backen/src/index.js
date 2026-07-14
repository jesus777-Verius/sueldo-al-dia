// require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { sequelize } = require('./models');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const companyRoutes = require('./routes/companies');
const employeeRoutes = require('./routes/employees');
const departmentRoutes = require('./routes/departments');
const transactionRoutes = require('./routes/transactions');
const financeRoutes = require('./routes/finances');
const fundRoutes = require('./routes/fund');
const notificationRoutes = require('./routes/notifications');
const ticketRoutes = require('./routes/tickets');
const auditRoutes = require('./routes/audit');
const paymentMethodRoutes = require('./routes/paymentMethods');
const integrationRoutes = require('./routes/integrations');
const adminRoutes = require('./routes/admin');
const employeePortalRoutes = require('./routes/employeePortal');
const companyUserRoutes = require('./routes/companyUsers');
const reportRoutes = require('./routes/reports');
const publicRoutes = require('./routes/public');
const kycRoutes = require('./routes/kyc');
const employeeRequestRoutes = require('./routes/employeeRequests');
const securityRoutes = require('./routes/security');

const app = express();
const PORT = 4000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/companies', employeeRoutes);
app.use('/api/companies', departmentRoutes);
app.use('/api/companies', financeRoutes);
app.use('/api/companies', fundRoutes);
app.use('/api/companies', notificationRoutes);
app.use('/api/companies', ticketRoutes);
app.use('/api/companies', auditRoutes);
app.use('/api/companies', paymentMethodRoutes);
app.use('/api/companies', integrationRoutes);
app.use('/api/companies', companyUserRoutes);
app.use('/api/companies', reportRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/employees', employeePortalRoutes); // Rutas para empleados (cambio de /api/employee)
app.use('/api/notifications', notificationRoutes); // Rutas para notificaciones (directas)
app.use('/api/public', publicRoutes);
app.use('/api/kyc', kycRoutes);
app.use('/api/employee-requests', employeeRequestRoutes);
app.use('/api/security', securityRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Servir el frontend compilado (carpeta public) si existe — para producción
const publicDir = path.join(__dirname, '..', 'public');
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

// Error handler
app.use(errorHandler);

// Start server
async function start() {
  try {
    // NOTA: no usar { alter: true } — en SQLite reconstruye tablas y puede
    // perder datos/columnas (ej. company_id). El esquema se crea con el seed.
    await sequelize.sync();
    console.log('Base de datos sincronizada');

    app.listen(PORT, () => {
      console.log(`Servidor corriendo en puerto ${PORT}`);
    });
  } catch (err) {
    console.error('Error al iniciar servidor:', err);
    process.exit(1);
  }
}

start();

// Biometric routes
const biometricRoutes = require('./routes/biometric');
app.use('/api/biometric', biometricRoutes);
