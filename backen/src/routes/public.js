const { Router } = require('express');
const fs = require('fs');
const path = require('path');

const router = Router();

const CONTACTS_FILE = path.join(__dirname, '..', '..', 'contact-requests.json');

// Solicitudes de demostración desde la landing page
router.post('/contact', (req, res) => {
  const { nombre, email, empresa, cargo, mensaje } = req.body;
  if (!nombre || !email || !empresa) {
    return res.status(400).json({ error: 'Nombre, email y empresa son requeridos' });
  }

  let contacts = [];
  try {
    if (fs.existsSync(CONTACTS_FILE)) {
      contacts = JSON.parse(fs.readFileSync(CONTACTS_FILE, 'utf8'));
    }
  } catch {
    contacts = [];
  }

  contacts.push({
    id: Date.now().toString(36),
    nombre,
    email,
    empresa,
    cargo: cargo || '',
    mensaje: mensaje || '',
    receivedAt: new Date().toISOString(),
  });

  try {
    fs.writeFileSync(CONTACTS_FILE, JSON.stringify(contacts, null, 2));
  } catch (e) {
    return res.status(500).json({ error: 'No se pudo guardar la solicitud' });
  }

  res.status(201).json({ message: 'Solicitud recibida, te contactaremos pronto' });
});

module.exports = router;
