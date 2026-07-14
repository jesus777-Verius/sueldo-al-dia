const { Integration, SyncLog, Webhook, Employee, AuditLog } = require('../models');

// ---------- helpers ----------
function safeParse(str, fallback) {
  if (str === null || str === undefined) return fallback;
  if (typeof str === 'object') return str; // ya parseado
  try {
    const parsed = JSON.parse(str);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
}

function maskApiKey(apiKey) {
  if (!apiKey) return '';
  const str = String(apiKey);
  if (str.length <= 4) return '••••' + str;
  const last4 = str.slice(-4);
  // Conservar un prefijo legible si existe (ej. 'sk_test_')
  const underscoreIdx = str.lastIndexOf('_');
  let prefix = '';
  if (underscoreIdx > -1 && underscoreIdx < str.length - 4) {
    prefix = str.slice(0, underscoreIdx + 1);
  }
  return `${prefix}••••${last4}`;
}

// Da forma a la integración tal como la espera el frontend.
function shapeIntegration(integration) {
  const plain = integration.toJSON ? integration.toJSON() : integration;
  const notificationSettings = safeParse(plain.notificationSettings, {});
  const preferences = safeParse(plain.preferences, {});

  return {
    ...plain,
    connected: plain.status === 'connected',
    lastSync: plain.lastSyncAt,
    endpoint: plain.endpoint,
    apiKeyMasked: maskApiKey(plain.apiKey),
    notificationSettings,
    preferences,
    // preferencias planas con fallback desde preferences
    withdrawLimit: preferences.withdrawLimit,
    payFrequency: preferences.payFrequency,
    minWithdraw: preferences.minWithdraw,
    maxTransaction: preferences.maxTransaction,
  };
}

function shapeWebhook(webhook) {
  const plain = webhook.toJSON ? webhook.toJSON() : webhook;
  return {
    id: plain.id,
    url: plain.url,
    active: plain.active,
    events: safeParse(plain.events, []),
  };
}

function shapeSyncLog(log) {
  const plain = log.toJSON ? log.toJSON() : log;
  return {
    id: plain.id,
    date: plain.date,
    fecha: plain.date,
    tipo: plain.type === 'auto' ? 'Automática' : 'Manual',
    type: plain.type,
    detalle: plain.detail,
    detail: plain.detail,
    regs: plain.recordsCount,
    recordsCount: plain.recordsCount,
    estado: plain.status === 'success' ? 'Exitosa' : 'Error',
    status: plain.status,
  };
}

// ---------- controllers ----------
exports.getIntegration = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    let integration = await Integration.findOne({ where: { companyId } });
    if (!integration) {
      integration = await Integration.create({ companyId });
    }
    res.json(shapeIntegration(integration));
  } catch (err) {
    next(err);
  }
};

exports.updateIntegration = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    let integration = await Integration.findOne({ where: { companyId } });
    if (!integration) {
      integration = await Integration.create({ companyId });
    }

    const { endpoint, apiKey } = req.body;
    await integration.update({
      endpoint: endpoint !== undefined ? endpoint : integration.endpoint,
      apiKey: apiKey !== undefined ? apiKey : integration.apiKey,
      status: 'connected',
    });

    res.json(shapeIntegration(integration));
  } catch (err) {
    next(err);
  }
};

exports.sync = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const integration = await Integration.findOne({ where: { companyId } });
    if (!integration) return res.status(404).json({ error: 'Integración no configurada' });

    // recordsCount simulado realista: cantidad de empleados de la empresa.
    let recordsCount = 24;
    try {
      const empCount = await Employee.count({ where: { companyId } });
      if (empCount && empCount > 0) recordsCount = empCount;
    } catch (e) {
      recordsCount = 24;
    }

    const syncLog = await SyncLog.create({
      integrationId: integration.id,
      date: new Date(),
      type: req.body.type || 'manual',
      detail: 'Sincronización iniciada manualmente',
      recordsCount,
      status: 'success',
    });

    await integration.update({ lastSyncAt: new Date() });

    res.json(shapeSyncLog(syncLog));
  } catch (err) {
    next(err);
  }
};

exports.testConnection = async (req, res, next) => {
  try {
    const integration = await Integration.findOne({ where: { companyId: req.params.companyId } });
    res.json({ success: true, message: 'Conexión exitosa', status: integration?.status || 'disconnected' });
  } catch (err) {
    next(err);
  }
};

exports.disconnect = async (req, res, next) => {
  try {
    const integration = await Integration.findOne({ where: { companyId: req.params.companyId } });
    if (integration) {
      await integration.update({ status: 'disconnected', apiKey: null });
    }
    res.json({ message: 'Integración desconectada' });
  } catch (err) {
    next(err);
  }
};

exports.getWebhooks = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const webhooks = await Webhook.findAll({ where: { companyId } });
    res.json(webhooks.map(shapeWebhook));
  } catch (err) {
    next(err);
  }
};

exports.createWebhook = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const { url, events } = req.body;
    const webhook = await Webhook.create({
      companyId,
      url,
      events: Array.isArray(events) ? JSON.stringify(events) : '[]',
      active: req.body.active !== undefined ? req.body.active : true,
    });
    res.status(201).json(shapeWebhook(webhook));
  } catch (err) {
    next(err);
  }
};

exports.deleteWebhook = async (req, res, next) => {
  try {
    const webhook = await Webhook.findByPk(req.params.id);
    if (!webhook) return res.status(404).json({ error: 'Webhook no encontrado' });
    await webhook.destroy();
    res.json({ message: 'Webhook eliminado' });
  } catch (err) {
    next(err);
  }
};

exports.toggleWebhook = async (req, res, next) => {
  try {
    const webhook = await Webhook.findByPk(req.params.id);
    if (!webhook) return res.status(404).json({ error: 'Webhook no encontrado' });
    await webhook.update({ active: !webhook.active });
    res.json(shapeWebhook(webhook));
  } catch (err) {
    next(err);
  }
};

exports.getSyncLogs = async (req, res, next) => {
  try {
    const integration = await Integration.findOne({ where: { companyId: req.params.companyId } });
    if (!integration) return res.json([]);

    const logs = await SyncLog.findAll({
      where: { integrationId: integration.id },
      order: [['date', 'DESC']],
    });
    res.json(logs.map(shapeSyncLog));
  } catch (err) {
    next(err);
  }
};

exports.updatePreferences = async (req, res, next) => {
  try {
    const integration = await Integration.findOne({ where: { companyId: req.params.companyId } });
    if (!integration) return res.status(404).json({ error: 'Integración no encontrada' });

    const updates = {};

    if (req.body.notificationSettings !== undefined) {
      updates.notificationSettings = JSON.stringify(req.body.notificationSettings);
    }

    // preferences base: lo que venga en body.preferences o lo ya guardado
    let preferences = safeParse(integration.preferences, {});
    let preferencesTouched = false;

    if (req.body.preferences !== undefined) {
      preferences = req.body.preferences && typeof req.body.preferences === 'object'
        ? { ...req.body.preferences }
        : safeParse(req.body.preferences, {});
      preferencesTouched = true;
    }

    // campos planos sueltos -> mezclar dentro de preferences
    const flatKeys = ['withdrawLimit', 'payFrequency', 'minWithdraw', 'maxTransaction'];
    for (const key of flatKeys) {
      if (req.body[key] !== undefined) {
        preferences[key] = req.body[key];
        preferencesTouched = true;
      }
    }

    if (preferencesTouched) {
      updates.preferences = JSON.stringify(preferences);
    }

    if (Object.keys(updates).length > 0) {
      await integration.update(updates);
    }

    res.json(shapeIntegration(integration));
  } catch (err) {
    next(err);
  }
};
