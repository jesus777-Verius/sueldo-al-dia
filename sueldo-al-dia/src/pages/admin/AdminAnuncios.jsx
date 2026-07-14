import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const TIPOS = [
  { value: 'alerta', label: 'Alerta', color: '#dc2626', icon: 'warning' },
  { value: 'sistema', label: 'Sistema', color: '#6366f1', icon: 'info' },
  { value: 'info', label: 'Informativo', color: '#0891b2', icon: 'info' },
]

const ROLES = ['admin', 'empresa', 'empleado']

export default function AdminAnuncios() {
  const [form, setForm] = useState({ title: '', message: '', type: 'sistema', targetRoles: [], targetCompanyIds: [] })
  const [companies, setCompanies] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [toast, setToast] = useState(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      const [notifRes, compRes] = await Promise.all([
        api.get('/admin/notifications', { params: { type: 'sistema' } }),
        api.get('/admin/companies'),
      ])
      setHistory(Array.isArray(notifRes.data) ? notifRes.data : notifRes.data.notifications || [])
      setCompanies(Array.isArray(compRes.data) ? compRes.data : compRes.data.companies || [])
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))

  const toggleRole = (role) => {
    setForm((prev) => {
      const roles = prev.targetRoles.includes(role)
        ? prev.targetRoles.filter((r) => r !== role)
        : [...prev.targetRoles, role]
      return { ...prev, targetRoles: roles }
    })
  }

  const toggleCompany = (id) => {
    setForm((prev) => {
      const ids = prev.targetCompanyIds.includes(id)
        ? prev.targetCompanyIds.filter((c) => c !== id)
        : [...prev.targetCompanyIds, id]
      return { ...prev, targetCompanyIds: ids }
    })
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.message.trim()) {
      setToast({ type: 'error', message: 'Título y mensaje son obligatorios' })
      return
    }
    if (form.targetRoles.length === 0) {
      setToast({ type: 'error', message: 'Selecciona al menos un rol destino' })
      return
    }
    try {
      setSending(true)
      await api.post('/admin/broadcast', form)
      setToast({ type: 'success', message: 'Anuncio enviado correctamente' })
      setForm({ title: '', message: '', type: 'sistema', targetRoles: [], targetCompanyIds: [] })
      fetchData()
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Error al enviar anuncio' })
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1>Sistema de Anuncios y Broadcast</h1>
          <p style={{ color: '#6b7280', margin: 0 }}>Envía notificaciones y anuncios a la plataforma</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
        <div className="dash-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#6366f1' }}>campaign</span>
            Nuevo Anuncio
          </h2>
          <form onSubmit={handleSend}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.35rem', fontSize: '0.85rem' }}>Título *</label>
              <input
                type="text"
                className="dash-input"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Título del anuncio"
                style={{ width: '100%', padding: '0.55rem 0.75rem', border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.9rem' }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.35rem', fontSize: '0.85rem' }}>Mensaje *</label>
              <textarea
                className="dash-input"
                value={form.message}
                onChange={(e) => updateField('message', e.target.value)}
                placeholder="Escribe el mensaje del anuncio..."
                rows={5}
                style={{ width: '100%', padding: '0.55rem 0.75rem', border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.9rem', resize: 'vertical' }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.35rem', fontSize: '0.85rem' }}>Tipo</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {TIPOS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    className={`btn ${form.type === t.value ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => updateField('type', t.value)}
                    style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{t.icon}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.35rem', fontSize: '0.85rem' }}>Roles destino *</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`btn ${form.targetRoles.includes(r) ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => toggleRole(r)}
                    style={{ fontSize: '0.82rem', textTransform: 'capitalize' }}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.35rem', fontSize: '0.85rem' }}>
                Empresas destino <span style={{ fontWeight: 400, color: '#9ca3af' }}>(opcional — vacío = todas)</span>
              </label>
              <div style={{ maxHeight: 140, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 6, padding: '0.5rem' }}>
                {companies.length === 0 ? (
                  <p style={{ color: '#9ca3af', fontSize: '0.82rem', margin: 0 }}>No hay empresas registradas</p>
                ) : (
                  companies.map((c) => (
                    <label
                      key={c.id || c._id}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.25rem 0', cursor: 'pointer', fontSize: '0.85rem' }}
                    >
                      <input
                        type="checkbox"
                        checked={form.targetCompanyIds.includes(c.id || c._id)}
                        onChange={() => toggleCompany(c.id || c._id)}
                      />
                      {c.nombre || c.name}
                    </label>
                  ))
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={sending}
              style={{ width: '100%', padding: '0.65rem', fontSize: '0.95rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {sending ? (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, animation: 'spin 1s linear infinite' }}>progress_activity</span>
                  Enviando...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>send</span>
                  Enviar Anuncio
                </>
              )}
            </button>
          </form>
        </div>

        <div className="dash-card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#6b7280' }}>history</span>
            Historial de Anuncios
          </h2>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 36, color: '#6366f1', animation: 'spin 1s linear infinite' }}>progress_activity</span>
            </div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 36 }}>notifications_off</span>
              <p style={{ marginTop: '0.5rem' }}>No hay anuncios enviados</p>
            </div>
          ) : (
            <div style={{ maxHeight: 500, overflowY: 'auto' }}>
              {history.map((n, i) => {
                const id = n.id || n._id || i
                const tipo = TIPOS.find((t) => t.value === n.type) || TIPOS[1]
                return (
                  <div
                    key={id}
                    style={{
                      padding: '0.85rem',
                      borderRadius: 8,
                      border: '1px solid #e5e7eb',
                      marginBottom: '0.65rem',
                      borderLeft: `4px solid ${tipo.color}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.35rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{n.title}</span>
                      <span
                        className="status-badge"
                        style={{ color: tipo.color, fontSize: '0.72rem' }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: 'middle', marginRight: 2 }}>{tipo.icon}</span>
                        {tipo.label}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#6b7280', lineHeight: 1.4 }}>{n.message}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.75rem', color: '#9ca3af' }}>
                      <span>
                        <span className="material-symbols-outlined" style={{ fontSize: 13, verticalAlign: 'middle' }}>group</span>
                        {(n.targetRoles || []).join(', ') || 'Todos'}
                      </span>
                      <span>{n.createdAt ? new Date(n.createdAt).toLocaleDateString('es-PE') : '—'}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
