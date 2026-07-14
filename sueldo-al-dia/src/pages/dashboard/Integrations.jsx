import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

function Integrations() {
  const { user } = useAuth()
  const [showWebhook, setShowWebhook] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [webhooks, setWebhooks] = useState([])
  const [newUrl, setNewUrl] = useState('')
  const [newEvents, setNewEvents] = useState(['pago.completado', 'pago.rechazado'])
  const [syncLogOpen, setSyncLogOpen] = useState(false)
  const [syncLogs, setSyncLogs] = useState([])
  const [b2bConfig, setB2bConfig] = useState(null)
  const [notif, setNotif] = useState({})
  const [prefs, setPrefs] = useState({})
  const [showApiKey, setShowApiKey] = useState(false)
  const [editB2b, setEditB2b] = useState(false)
  const [b2bForm, setB2bForm] = useState({ endpoint: '', apiKey: '' })
  const [feedback, setFeedback] = useState('')

  const eventsList = ['pago.completado', 'pago.rechazado', 'empleado.creado', 'empleado.actualizado', 'sincronizacion.completada', 'limite.excedido']

  useEffect(() => {
    if (!user?.companyId) return
    const cid = user.companyId
    Promise.all([
      api.get(`/companies/${cid}/integrations`),
      api.get(`/companies/${cid}/integrations/webhooks`),
      api.get(`/companies/${cid}/integrations/sync-logs`),
    ]).then(([i, w, s]) => {
      const data = i.data || {}
      setB2bConfig(data)
      setNotif(data.notificationSettings || {})
      setPrefs({
        withdrawLimit: data.preferences?.withdrawLimit ?? data.withdrawLimit ?? '40',
        payFrequency: data.preferences?.payFrequency ?? data.payFrequency ?? 'quincenal',
        minWithdraw: data.preferences?.minWithdraw ?? data.minWithdraw ?? 10,
        maxTransaction: data.preferences?.maxTransaction ?? data.maxTransaction ?? 200,
      })
      setB2bForm({ endpoint: data.endpoint ?? '', apiKey: '' })
      setWebhooks(w.data)
      setSyncLogs(s.data)
    }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }, [user?.companyId])

  const toggleNotif = (key) => {
    if (!user?.companyId) return
    const next = { ...notif, [key]: !notif[key] }
    setNotif(next)
    api.put(`/companies/${user.companyId}/integrations/preferences`, { notificationSettings: next }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleSavePrefs = () => {
    if (!user?.companyId) return
    api.put(`/companies/${user.companyId}/integrations/preferences`, {
      preferences: prefs,
      withdrawLimit: prefs.withdrawLimit,
      payFrequency: prefs.payFrequency,
      minWithdraw: prefs.minWithdraw,
      maxTransaction: prefs.maxTransaction,
    }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleSaveB2b = () => {
    if (!user?.companyId) return
    api.put(`/companies/${user.companyId}/integrations/b2b`, { endpoint: b2bForm.endpoint, apiKey: b2bForm.apiKey })
      .then(() => api.get(`/companies/${user.companyId}/integrations`))
      .then(r => { setB2bConfig(r.data); setEditB2b(false) })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleCopyKey = () => {
    const key = b2bConfig?.apiKeyMasked ?? ''
    if (!key) { setFeedback('No hay API Key configurada'); return }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(key)
        .then(() => { setFeedback('API Key copiada al portapapeles'); setTimeout(() => setFeedback(''), 3000) })
        .catch(() => setFeedback('No se pudo copiar la API Key'))
    }
  }

  const toggleEvent = (e) => {
    setNewEvents(prev => prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e])
  }

  const handleSync = () => {
    if (!user?.companyId) return
    api.post(`/companies/${user.companyId}/integrations/b2b/sync`)
      .then(() => api.get(`/companies/${user.companyId}/integrations/sync-logs`))
      .then(r => setSyncLogs(r.data))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleTest = () => {
    if (!user?.companyId) return
    setFeedback('Probando conexión...')
    api.post(`/companies/${user.companyId}/integrations/b2b/test`)
      .then(res => { setFeedback(res.data?.message || 'Conexión exitosa'); setTimeout(() => setFeedback(''), 4000) })
      .catch(err => setLoadError(err.response?.data?.error || 'No se pudo probar la conexión'))
  }

  const handleDisconnect = () => {
    if (!user?.companyId) return
    api.delete(`/companies/${user.companyId}/integrations/b2b/disconnect`)
      .then(() => setB2bConfig(null))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleAddWebhook = () => {
    if (!newUrl.trim() || !user?.companyId) return
    api.post(`/companies/${user.companyId}/integrations/webhooks`, { url: newUrl, events: newEvents })
      .then(() => {
        setNewUrl('')
        setNewEvents(['pago.completado', 'pago.rechazado'])
        setShowWebhook(false)
        return api.get(`/companies/${user.companyId}/integrations/webhooks`)
      })
      .then(r => setWebhooks(r.data))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleToggleWebhook = (id, current) => {
    if (!user?.companyId) return
    api.patch(`/companies/${user.companyId}/integrations/webhooks/${id}/toggle`)
      .then(() => {
        setWebhooks(prev => prev.map(w => w.id === id ? { ...w, active: !current } : w))
      }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleDeleteWebhook = (id) => {
    if (!user?.companyId) return
    api.delete(`/companies/${user.companyId}/integrations/webhooks/${id}`)
      .then(() => setWebhooks(prev => prev.filter(w => w.id !== id)))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const b2b = b2bConfig ?? {}

  return (
    <div>
      <div className="dash-page-header">
        <h1>Configuración e integraciones</h1>
        <p className="dash-page-sub">Gestiona la conexión con tu software de RRHH y las preferencias de la plataforma</p>
      </div>

      {loadError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{loadError}</div>}
      {feedback && <div style={{ background: '#fff7ed', color: '#9a3412', border: '1px solid #ffedd5', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>info</span>{feedback}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #10b981, #34d399)' }}>
              <span className="material-symbols-outlined">api</span>
            </div>
            <div className="kpi-trend up">
              <span className="material-symbols-outlined">check_circle</span>
              Online
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Conexión B2B</span>
            <span className="kpi-value">{b2b.connected ? 'Conectada' : 'Desconectada'}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #f97316, #fb923c)' }}>
              <span className="material-symbols-outlined">webhook</span>
            </div>
            <div className="kpi-trend neutral">
              <span className="material-symbols-outlined">settings_ethernet</span>
              {webhooks.length}
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Webhooks activos</span>
            <span className="kpi-value">{webhooks.length}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
              <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>sync</span>
            </div>
            {syncLogs.length > 0 && (
              <div className="kpi-trend up">
                <span className="material-symbols-outlined">trending_up</span>
                {Math.round((syncLogs.filter(s => s.estado === 'Exitosa').length / syncLogs.length) * 100)}%
              </div>
            )}
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Sync exitosas</span>
            <span className="kpi-value">{syncLogs.filter(s => s.estado === 'Exitosa').length}/{syncLogs.length}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
              <span className="material-symbols-outlined" style={{ color: '#d97706' }}>notifications_active</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Alertas activas</span>
            <span className="kpi-value">{Object.values(notif).filter(Boolean).length}</span>
          </div>
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Conexión B2B</h2>
            <span className={`conn-badge ${b2b.connected ? 'connected' : ''}`}>
              <span className={`status-dot ${b2b.connected ? 'active' : ''}`} />
              {b2b.connected ? 'Conectado' : 'Desconectado'}
            </span>
          </div>
          <p className="dash-card-desc">Conecta tu sistema de nómina con SueldoAlDía para sincronizar empleados y salarios automáticamente.</p>
          <div className="conn-info">
            <div className="conn-row">
              <span className="conn-label">Última sincronización</span>
              <strong className="conn-val">{b2b.lastSync ? new Date(b2b.lastSync).toLocaleString('es-VE') : 'Nunca'}</strong>
            </div>
            <div className="conn-row">
              <span className="conn-label">Endpoint API</span>
              <div className="conn-copy">
                <code>{b2b.endpoint || 'No configurado'}</code>
                <button className="btn btn-sm btn-outline" onClick={() => setEditB2b(v => !v)}>Editar</button>
              </div>
            </div>
            <div className="conn-row">
              <span className="conn-label">API Key</span>
              <div className="conn-copy">
                <code>{b2b.apiKeyMasked ? (showApiKey ? b2b.apiKeyMasked : '••••••••••••••••••••') : 'No configurada'}</code>
                {b2b.apiKeyMasked && <button className="btn btn-sm btn-outline" onClick={() => setShowApiKey(v => !v)}>{showApiKey ? 'Ocultar' : 'Mostrar'}</button>}
                {b2b.apiKeyMasked && <button className="btn btn-sm btn-outline" onClick={handleCopyKey}>Copiar</button>}
              </div>
            </div>
          </div>
          {editB2b && (
            <div className="webhook-form">
              <div className="conn-field">
                <label>Endpoint API</label>
                <input type="url" placeholder="https://api.nomina.empresa.com/v1" value={b2bForm.endpoint}
                  onChange={e => setB2bForm(prev => ({ ...prev, endpoint: e.target.value }))} />
              </div>
              <div className="conn-field">
                <label>API Key</label>
                <input type="text" placeholder="sk_live_..." value={b2bForm.apiKey}
                  onChange={e => setB2bForm(prev => ({ ...prev, apiKey: e.target.value }))} />
              </div>
              <div className="wizard-actions" style={{ marginTop: 12, paddingTop: 12 }}>
                <button className="btn btn-primary btn-sm" onClick={handleSaveB2b}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                  Guardar conexión
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => setEditB2b(false)}>Cancelar</button>
              </div>
            </div>
          )}
          <div className="conn-actions">
            <button className="btn btn-primary btn-sm" onClick={handleSync}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>sync</span>
              Sincronizar ahora
            </button>
            <button className="btn btn-outline btn-sm" onClick={handleTest}>Probar conexión</button>
            <button className="btn btn-outline btn-sm" style={{ color: '#ef4444' }} onClick={handleDisconnect}>Desconectar</button>
          </div>
        </div>

        <div className="dash-card">
          <h2>Notificaciones y alertas</h2>
          <p className="dash-card-desc">Configura las alertas automáticas para mantenerte informado de la operación.</p>
          <div className="notif-opts">
            <label className="notif-row" onClick={() => toggleNotif('limitReached')}>
              <span className="notif-ui">
                <span className="material-symbols-outlined notif-ui-icon">trending_up</span>
                <div>
                  <strong>Límite de retiro alcanzado</strong>
                  <p>Cuando un empleado alcanza el 90% del límite</p>
                </div>
              </span>
              <div className="toggle">
                <div className={`toggle-knob ${notif.limitReached ? 'on' : ''}`} />
              </div>
            </label>
            <label className="notif-row" onClick={() => toggleNotif('newEmployee')}>
              <span className="notif-ui">
                <span className="material-symbols-outlined notif-ui-icon">person_add</span>
                <div>
                  <strong>Nuevo empleado registrado</strong>
                  <p>Cuando se agrega un empleado desde la API</p>
                </div>
              </span>
              <div className="toggle">
                <div className={`toggle-knob ${notif.newEmployee ? 'on' : ''}`} />
              </div>
            </label>
            <label className="notif-row" onClick={() => toggleNotif('paymentError')}>
              <span className="notif-ui">
                <span className="material-symbols-outlined notif-ui-icon">error_outline</span>
                <div>
                  <strong>Error en pago móvil</strong>
                  <p>Cuando un disbursement es rechazado</p>
                </div>
              </span>
              <div className="toggle">
                <div className={`toggle-knob ${notif.paymentError ? 'on' : ''}`} />
              </div>
            </label>
            <label className="notif-row" onClick={() => toggleNotif('operationalIncident')}>
              <span className="notif-ui">
                <span className="material-symbols-outlined notif-ui-icon">report</span>
                <div>
                  <strong>Incidencia operativa</strong>
                  <p>Fallos en sincronización o integración</p>
                </div>
              </span>
              <div className="toggle">
                <div className={`toggle-knob ${notif.operationalIncident ? 'on' : ''}`} />
              </div>
            </label>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Webhooks</h2>
          <button className="btn btn-sm btn-primary" onClick={() => setShowWebhook(true)}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
            Agregar webhook
          </button>
        </div>
        <p className="dash-card-desc">Recibe notificaciones en tu servidor cuando ocurran eventos en la plataforma.</p>
        {webhooks.map((wh, i) => (
          <div key={wh.id ?? i} className="webhook-card">
            <div className="wh-head">
              <div className="wh-url">
                <span className="material-symbols-outlined wh-icon">webhook</span>
                <code>{wh.url}</code>
              </div>
              <div className="wh-right">
                <span className={`wh-status ${wh.active ? 'active' : ''}`}>{wh.active ? 'Activo' : 'Inactivo'}</span>
                <label className="toggle">
                  <div className={`toggle-knob ${wh.active ? 'on' : ''}`} onClick={() => handleToggleWebhook(wh.id, wh.active)} />
                </label>
              </div>
            </div>
            <div className="wh-events">
              {(wh.events || []).map((ev, j) => (
                <span key={j} className="wh-event-badge">{ev}</span>
              ))}
            </div>
            <button className="btn btn-sm btn-outline" style={{ color: '#ef4444', marginTop: 8 }} onClick={() => handleDeleteWebhook(wh.id)}>Eliminar</button>
          </div>
        ))}

        {showWebhook && (
          <div className="webhook-form">
            <div className="conn-field">
              <label>URL del webhook</label>
              <input type="url" placeholder="https://tu-servidor.com/webhook" value={newUrl} onChange={e => setNewUrl(e.target.value)} />
            </div>
            <div className="conn-field">
              <label>Eventos</label>
              <div className="wh-event-grid">
                {eventsList.map(ev => (
                  <label key={ev} className="wh-event-opt">
                    <input type="checkbox" checked={newEvents.includes(ev)} onChange={() => toggleEvent(ev)} />
                    <span>{ev}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="wizard-actions" style={{ marginTop: 12, paddingTop: 12 }}>
              <button className="btn btn-primary btn-sm" onClick={handleAddWebhook}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                Guardar webhook
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => setShowWebhook(false)}>Cancelar</button>
            </div>
          </div>
        )}
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Log de sincronización</h2>
          <button className="btn btn-sm btn-outline" onClick={() => setSyncLogOpen(!syncLogOpen)}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{syncLogOpen ? 'expand_less' : 'expand_more'}</span>
            {syncLogOpen ? 'Ocultar' : 'Ver todos'}
          </button>
        </div>
        <div style={{ display: syncLogOpen ? 'block' : 'none' }}>
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Detalle</th>
                  <th>Registros</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {syncLogs.map((s, i) => (
                  <tr key={i}>
                    <td className="td-mono">{s.fecha}</td>
                    <td><span className={`sync-type ${s.tipo === 'Manual' ? 'manual' : ''}`}>{s.tipo}</span></td>
                    <td>{s.detalle}</td>
                    <td>{s.regs}</td>
                    <td><span className={`status-badge ${s.estado === 'Exitosa' ? 'success' : 'error'}`}>{s.estado}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {!syncLogOpen && (
          <div className="sync-summary">
            <span className="sync-summary-text">Últimas {syncLogs.length} sincronizaciones — Haz clic en "Ver todos" para ver el detalle completo.</span>
          </div>
        )}
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Preferencias de la plataforma</h2>
        </div>
        <div className="pref-grid">
          <div className="pref-item with-icon">
            <span className="material-symbols-outlined pref-field-icon">percent</span>
            <div className="pref-field-body">
              <label>Límite global de retiro</label>
              <select value={String(prefs.withdrawLimit ?? '40')} onChange={e => setPrefs(prev => ({ ...prev, withdrawLimit: e.target.value }))}>
                <option value="30">Máximo 30%</option>
                <option value="40">Máximo 40%</option>
                <option value="50">Máximo 50%</option>
                <option value="60">Máximo 60%</option>
              </select>
            </div>
          </div>
          <div className="pref-item with-icon">
            <span className="material-symbols-outlined pref-field-icon">calendar_repeat</span>
            <div className="pref-field-body">
              <label>Frecuencia de pago</label>
              <select value={prefs.payFrequency ?? 'quincenal'} onChange={e => setPrefs(prev => ({ ...prev, payFrequency: e.target.value }))}>
                <option value="semanal">Semanal</option>
                <option value="quincenal">Quincenal</option>
                <option value="mensual">Mensual</option>
              </select>
            </div>
          </div>
          <div className="pref-item with-icon">
            <span className="material-symbols-outlined pref-field-icon">money_off</span>
            <div className="pref-field-body">
              <label>Monto mínimo de retiro</label>
              <input type="number" value={prefs.minWithdraw ?? 10} min={5} onChange={e => setPrefs(prev => ({ ...prev, minWithdraw: e.target.value }))} />
            </div>
          </div>
          <div className="pref-item with-icon">
            <span className="material-symbols-outlined pref-field-icon">account_balance_wallet</span>
            <div className="pref-field-body">
              <label>Monto máximo por transacción</label>
              <input type="number" value={prefs.maxTransaction ?? 200} min={50} onChange={e => setPrefs(prev => ({ ...prev, maxTransaction: e.target.value }))} />
            </div>
          </div>
        </div>
        <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={handleSavePrefs}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>save</span>
          Guardar cambios
        </button>
      </div>
    </div>
  )
}

export default Integrations
