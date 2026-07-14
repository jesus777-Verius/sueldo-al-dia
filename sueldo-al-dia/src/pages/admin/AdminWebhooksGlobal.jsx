import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const LOG_STATUS = {
  success: { label: 'Éxito', color: '#10b981', icon: 'check_circle' },
  error: { label: 'Error', color: '#ef4444', icon: 'cancel' },
  warning: { label: 'Advertencia', color: '#f59e0b', icon: 'warning' }
}

export default function AdminWebhooksGlobal() {
  const [webhooks, setWebhooks] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [activeTab, setActiveTab] = useState('webhooks')
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/admin/webhooks')
      setWebhooks(Array.isArray(res.data?.webhooks) ? res.data.webhooks : Array.isArray(res.data) ? res.data : [])
      setLogs(Array.isArray(res.data?.logs) ? res.data.logs : [])
    } catch (err) {
      setError('Error al cargar los webhooks')
      setToast({ type: 'error', message: 'No se pudieron cargar los webhooks' })
    } finally {
      setLoading(false)
    }
  }

  const filteredWebhooks = webhooks.filter(wh => {
    if (!search) return true
    const term = search.toLowerCase()
    return (wh.empresa || wh.companyName || '').toLowerCase().includes(term) ||
           (wh.url || '').toLowerCase().includes(term)
  })

  const filteredLogs = logs.filter(log => {
    if (!search) return true
    const term = search.toLowerCase()
    return (log.empresa || log.companyName || '').toLowerCase().includes(term) ||
           (log.detail || log.detalle || '').toLowerCase().includes(term)
  })

  const totalWebhooks = webhooks.length
  const activeWebhooks = webhooks.filter(w => w.active || w.activo).length

  const totalLogs = logs.length
  const successLogs = logs.filter(l => l.status === 'success' || l.estado === 'exito').length
  const errorLogs = logs.filter(l => l.status === 'error' || l.estado === 'error').length

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', gap: 12 }}>
        <span className="material-symbols-outlined" style={{ animation: 'spin 1s linear infinite', color: '#6366f1' }}>
          progress_activity
        </span>
        <span style={{ color: '#94a3b8', fontSize: 14 }}>Cargando webhooks...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#ef4444' }}>error</span>
        <p style={{ color: '#ef4444', marginTop: 12 }}>{error}</p>
        <button className="btn btn-primary" onClick={loadData} style={{ marginTop: 16 }}>
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: '0 0 40px' }}>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: 10, color: '#6366f1' }}>
              webhook
            </span>
            Gestión de Webhooks Global
          </h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 14 }}>
            Visualiza todos los webhooks y logs de sincronización de la plataforma
          </p>
        </div>
        <button className="btn btn-outline" onClick={loadData}>
          <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>refresh</span>
          Actualizar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 20 }}>
        <StatTile icon="webhook" label="Total Webhooks" value={totalWebhooks} color="#6366f1" />
        <StatTile icon="check_circle" label="Activos" value={activeWebhooks} color="#10b981" />
        <StatTile icon="sync" label="Total Logs" value={totalLogs} color="#3b82f6" />
        <StatTile icon="error" label="Logs con Error" value={errorLogs} color="#ef4444" />
      </div>

      <div style={{ position: 'relative', marginBottom: 20, maxWidth: 400 }}>
        <span className="material-symbols-outlined" style={{
          position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
          fontSize: 20, color: '#64748b'
        }}>search</span>
        <input
          type="text"
          placeholder="Buscar por empresa o URL..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 14px 10px 38px',
            borderRadius: 8,
            border: '1px solid rgba(100,116,139,0.25)',
            background: 'rgba(15,23,42,0.6)',
            color: '#e2e8f0',
            fontSize: 14,
            outline: 'none'
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: 0, marginBottom: 0 }}>
        <button
          className={activeTab === 'webhooks' ? 'btn btn-primary' : 'btn btn-outline'}
          onClick={() => setActiveTab('webhooks')}
          style={{
            borderRadius: '10px 0 0 0',
            padding: '10px 24px',
            fontSize: 14,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>webhook</span>
          Webhooks ({filteredWebhooks.length})
        </button>
        <button
          className={activeTab === 'logs' ? 'btn btn-primary' : 'btn btn-outline'}
          onClick={() => setActiveTab('logs')}
          style={{
            borderRadius: '0 10px 0 0',
            padding: '10px 24px',
            fontSize: 14,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>history</span>
          Logs de Sincronización ({filteredLogs.length})
        </button>
      </div>

      {activeTab === 'webhooks' && (
        <div className="dash-card dash-table-wrapper" style={{
          borderRadius: '0 12px 12px 12px',
          overflow: 'hidden'
        }}>
          <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Empresa', 'URL', 'Eventos', 'Activo'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left',
                    padding: '14px 16px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    borderBottom: '1px solid rgba(100,116,139,0.15)'
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredWebhooks.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 44, display: 'block', marginBottom: 8, opacity: 0.4 }}>webhook</span>
                    No hay webhooks configurados.
                  </td>
                </tr>
              ) : (
                filteredWebhooks.map((wh, i) => (
                  <tr
                    key={wh.id || i}
                    style={{ borderBottom: '1px solid rgba(100,116,139,0.08)', transition: 'background 0.15s' }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(100,116,139,0.06)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <td style={{ padding: '14px 16px', fontSize: 14, fontWeight: 500 }}>
                      {wh.empresa || wh.companyName || 'Sin nombre'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: '#94a3b8', fontFamily: 'monospace', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {wh.url || '—'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {(wh.events || []).slice(0, 3).map((ev, j) => (
                          <span key={j} style={{
                            padding: '2px 8px',
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 600,
                            background: 'rgba(99,102,241,0.15)',
                            color: '#818cf8'
                          }}>
                            {ev}
                          </span>
                        ))}
                        {(wh.events || []).length > 3 && (
                          <span style={{
                            padding: '2px 8px',
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 600,
                            background: 'rgba(100,116,139,0.15)',
                            color: '#94a3b8'
                          }}>
                            +{wh.events.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className={`status-badge ${wh.active || wh.activo ? 'success' : 'error'}`}>
                        {wh.active || wh.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="dash-card dash-table-wrapper" style={{
          borderRadius: '0 12px 12px 12px',
          overflow: 'hidden'
        }}>
          <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Empresa', 'Estado', 'Detalle', 'Registros', 'Fecha'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left',
                    padding: '14px 16px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    borderBottom: '1px solid rgba(100,116,139,0.15)'
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 44, display: 'block', marginBottom: 8, opacity: 0.4 }}>history</span>
                    No hay logs de sincronización disponibles.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, i) => {
                  const ls = LOG_STATUS[log.status || log.estado] || { label: log.status || log.estado || 'Desconocido', color: '#94a3b8', icon: 'help' }
                  const dateStr = log.date || log.fecha
                    ? new Date(log.date || log.fecha).toLocaleString('es-VE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                    : '—'
                  return (
                    <tr
                      key={log.id || i}
                      style={{ borderBottom: '1px solid rgba(100,116,139,0.08)', transition: 'background 0.15s' }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(100,116,139,0.06)' }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                    >
                      <td style={{ padding: '14px 16px', fontSize: 14, fontWeight: 500 }}>
                        {log.empresa || log.companyName || 'Sin nombre'}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 12px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 600,
                          background: `${ls.color}18`,
                          color: ls.color,
                          border: `1px solid ${ls.color}40`
                        }}>
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                            {ls.icon}
                          </span>
                          {ls.label}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#cbd5e1', maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.detail || log.detalle || log.message || '—'}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#94a3b8', textAlign: 'center' }}>
                        {log.records ?? log.recordCount ?? log.registros ?? '—'}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 6 }}>schedule</span>
                        {dateStr}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'webhooks' && filteredWebhooks.length > 0 && (
        <div style={{ padding: '12px 16px', fontSize: 13, color: '#64748b' }}>
          Mostrando {filteredWebhooks.length} de {webhooks.length} webhooks
        </div>
      )}
      {activeTab === 'logs' && filteredLogs.length > 0 && (
        <div style={{ padding: '12px 16px', fontSize: 13, color: '#64748b' }}>
          Mostrando {filteredLogs.length} de {logs.length} logs
        </div>
      )}
    </div>
  )
}

function StatTile({ icon, label, value, color }) {
  return (
    <div className="dash-card" style={{
      padding: '20px',
      borderRadius: 12,
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 11,
        background: `${color}15`,
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <span className="material-symbols-outlined" style={{ color, fontSize: 22 }}>{icon}</span>
      </div>
      <div>
        <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#e2e8f0' }}>{value}</div>
        <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>{label}</div>
      </div>
    </div>
  )
}
