import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const STATUS_LABELS = {
  connected: { label: 'Conectada', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  disconnected: { label: 'Desconectada', color: '#6b7280', bg: 'rgba(107,114,128,0.12)' },
  error: { label: 'Error', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' }
}

const LOG_STATUS = {
  success: { label: 'Éxito', color: '#10b981' },
  error: { label: 'Error', color: '#ef4444' },
  warning: { label: 'Advertencia', color: '#f59e0b' }
}

export default function AdminIntegracionesGlobal() {
  const [integrations, setIntegrations] = useState([])
  const [webhooks, setWebhooks] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [activeTab, setActiveTab] = useState('integrations')
  const [expandedRow, setExpandedRow] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const [intRes, statsRes] = await Promise.all([
        api.get('/admin/integrations'),
        api.get('/admin/integrations/stats')
      ])
      setIntegrations(intRes.data?.integrations || [])
      setWebhooks(intRes.data?.webhooks || [])
      setStats(statsRes.data || null)
    } catch (err) {
      setError('Error al cargar las integraciones')
      setToast({ type: 'error', message: 'No se pudieron cargar las integraciones' })
    } finally {
      setLoading(false)
    }
  }

  function toggleExpandedRow(id) {
    setExpandedRow(expandedRow === id ? null : id)
  }

  function getFilteredIntegrations() {
    return integrations.filter((item) => {
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        const empresa = (item.empresa || item.companyName || '').toLowerCase()
        if (!empresa.includes(term)) return false
      }
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      return true
    })
  }

  function getFilteredWebhooks() {
    return webhooks.filter((wh) => {
      if (searchTerm) {
        const term = searchTerm.toLowerCase()
        const empresa = (wh.empresa || wh.companyName || '').toLowerCase()
        if (!empresa.includes(term)) return false
      }
      return true
    })
  }

  const filteredIntegrations = getFilteredIntegrations()
  const filteredWebhooks = getFilteredWebhooks()

  const statCards = stats
    ? [
        { label: 'Total integraciones', value: stats.total ?? integrations.length, icon: 'hub', color: '#6366f1' },
        { label: 'Conectadas', value: stats.connected ?? integrations.filter(i => i.status === 'connected').length, icon: 'link', color: '#10b981' },
        { label: 'Desconectadas', value: stats.disconnected ?? integrations.filter(i => i.status === 'disconnected').length, icon: 'link_off', color: '#6b7280' },
        { label: 'Con error', value: stats.errors ?? integrations.filter(i => i.status === 'error').length, icon: 'error', color: '#ef4444' },
        { label: 'Webhooks activos', value: stats.activeWebhooks ?? webhooks.filter(w => w.active).length, icon: 'webhook', color: '#f59e0b' },
        { label: 'Sin integrar', value: stats.notIntegrated ?? 0, icon: 'add_link', color: '#a855f7' }
      ]
    : []

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', gap: 12 }}>
        <span className="material-symbols-outlined" style={{ animation: 'spin 1s linear infinite', color: '#6366f1' }}>
          progress_activity
        </span>
        <span style={{ color: '#94a3b8', fontSize: 14 }}>Cargando integraciones...</span>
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
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#e2e8f0' }}>
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: 10, color: '#6366f1' }}>
              settings_input_component
            </span>
            Gestión de Integraciones Global
          </h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 14 }}>
            Supervisión de todas las integraciones y webhooks de la plataforma
          </p>
        </div>
        <button className="btn btn-outline" onClick={loadData}>
          <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>refresh</span>
          Actualizar
        </button>
      </div>

      {stats && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 16,
          marginBottom: 28
        }}>
          {statCards.map((card, i) => (
            <div key={i} className="dash-card" style={{
              padding: '20px',
              borderRadius: 12,
              background: 'rgba(30,41,59,0.6)',
              border: '1px solid rgba(100,116,139,0.15)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8,
                  background: `${card.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: card.color }}>{card.icon}</span>
                </div>
                <span style={{ color: '#94a3b8', fontSize: 13 }}>{card.label}</span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#e2e8f0' }}>{card.value}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 20,
        flexWrap: 'wrap'
      }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 360 }}>
          <span className="material-symbols-outlined" style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            fontSize: 20, color: '#64748b'
          }}>search</span>
          <input
            type="text"
            placeholder="Buscar por empresa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { key: 'all', label: 'Todas' },
            { key: 'connected', label: 'Conectadas' },
            { key: 'disconnected', label: 'Desconectadas' },
            { key: 'error', label: 'Con error' }
          ].map((f) => (
            <button
              key={f.key}
              className={statusFilter === f.key ? 'btn btn-primary' : 'btn btn-outline'}
              onClick={() => setStatusFilter(f.key)}
              style={{ padding: '8px 16px', fontSize: 13 }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 0, marginBottom: 0 }}>
        <button
          className={activeTab === 'integrations' ? 'btn btn-primary' : 'btn btn-outline'}
          onClick={() => setActiveTab('integrations')}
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
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>sync_alt</span>
          Integraciones ({filteredIntegrations.length})
        </button>
        <button
          className={activeTab === 'webhooks' ? 'btn btn-primary' : 'btn btn-outline'}
          onClick={() => setActiveTab('webhooks')}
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
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>webhook</span>
          Webhooks ({filteredWebhooks.length})
        </button>
      </div>

      {activeTab === 'integrations' && (
        <div className="dash-card dash-table-wrapper" style={{
          borderRadius: '0 12px 12px 12px',
          background: 'rgba(30,41,59,0.6)',
          border: '1px solid rgba(100,116,139,0.15)',
          overflow: 'hidden'
        }}>
          <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Empresa', 'Endpoint', 'Estado', 'Última Sincronización', 'Logs'].map((h) => (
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
              {filteredIntegrations.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8, opacity: 0.4 }}>search_off</span>
                    No se encontraron integraciones con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredIntegrations.map((item) => {
                  const st = STATUS_LABELS[item.status] || STATUS_LABELS.disconnected
                  const isExpanded = expandedRow === item.id
                  const hasError = item.status === 'error'
                  return (
                    <IntegrationRow
                      key={item.id || item.empresa}
                      item={item}
                      st={st}
                      hasError={hasError}
                      isExpanded={isExpanded}
                      onToggle={() => toggleExpandedRow(item.id)}
                    />
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'webhooks' && (
        <div className="dash-card dash-table-wrapper" style={{
          borderRadius: '0 12px 12px 12px',
          background: 'rgba(30,41,59,0.6)',
          border: '1px solid rgba(100,116,139,0.15)',
          overflow: 'hidden'
        }}>
          <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Empresa', 'URL', 'Eventos', 'Activo', 'Estado'].map((h) => (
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
                  <td colSpan={5} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8, opacity: 0.4 }}>webhook</span>
                    No hay webhooks configurados.
                  </td>
                </tr>
              ) : (
                filteredWebhooks.map((wh) => (
                  <tr key={wh.id || wh.url} style={{
                    borderBottom: '1px solid rgba(100,116,139,0.08)',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(100,116,139,0.06)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <td style={{ padding: '14px 16px', fontSize: 14, color: '#e2e8f0', fontWeight: 500 }}>
                      {wh.empresa || wh.companyName || 'Sin nombre'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: '#94a3b8', fontFamily: 'monospace', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {wh.url || '—'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {(wh.events || []).slice(0, 3).map((ev, i) => (
                          <span key={i} style={{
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
                      <div style={{
                        width: 40, height: 22, borderRadius: 11,
                        background: wh.active ? '#10b981' : '#4b5563',
                        position: 'relative',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}>
                        <div style={{
                          width: 16, height: 16, borderRadius: '50%',
                          background: '#fff',
                          position: 'absolute',
                          top: 3,
                          left: wh.active ? 21 : 3,
                          transition: 'left 0.2s'
                        }} />
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 12px',
                        borderRadius: 20,
                        fontSize: 12,
                        fontWeight: 600,
                        background: wh.active ? 'rgba(16,185,129,0.12)' : 'rgba(107,114,128,0.12)',
                        color: wh.active ? '#10b981' : '#6b7280',
                        border: `1px solid ${wh.active ? 'rgba(16,185,129,0.3)' : 'rgba(107,114,128,0.3)'}`
                      }}>
                        {wh.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'integrations' && filteredIntegrations.length > 0 && (
        <div style={{
          padding: '12px 16px',
          fontSize: 13,
          color: '#64748b'
        }}>
          Mostrando {filteredIntegrations.length} de {integrations.length} integraciones
        </div>
      )}
      {activeTab === 'webhooks' && filteredWebhooks.length > 0 && (
        <div style={{
          padding: '12px 16px',
          fontSize: 13,
          color: '#64748b'
        }}>
          Mostrando {filteredWebhooks.length} de {webhooks.length} webhooks
        </div>
      )}
    </div>
  )
}

function IntegrationRow({ item, st, hasError, isExpanded, onToggle }) {
  const logs = item.recentLogs || item.logs || []
  const lastSync = item.lastSync
    ? new Date(item.lastSync).toLocaleString('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Nunca'

  return (
    <>
      <tr
        style={{
          borderBottom: '1px solid rgba(100,116,139,0.08)',
          background: hasError ? 'rgba(239,68,68,0.06)' : isExpanded ? 'rgba(99,102,241,0.06)' : 'transparent',
          transition: 'background 0.15s',
          cursor: 'pointer'
        }}
        onClick={onToggle}
        onMouseEnter={(e) => { if (!hasError) e.currentTarget.style.background = 'rgba(100,116,139,0.06)' }}
        onMouseLeave={(e) => { if (!hasError && !isExpanded) e.currentTarget.style.background = 'transparent' }}
      >
        <td style={{ padding: '14px 16px', fontSize: 14, color: '#e2e8f0', fontWeight: 500 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: st.color, transition: 'transform 0.2s', transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>
              chevron_right
            </span>
            {hasError && (
              <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#ef4444' }}>error</span>
            )}
            {item.empresa || item.companyName || 'Sin nombre'}
          </div>
        </td>
        <td style={{ padding: '14px 16px', fontSize: 13, color: '#94a3b8', fontFamily: 'monospace', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.endpoint || '—'}
        </td>
        <td style={{ padding: '14px 16px' }}>
          <span style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: 20,
            fontSize: 12,
            fontWeight: 600,
            background: st.bg,
            color: st.color,
            border: `1px solid ${st.color}40`
          }}>
            {st.label}
          </span>
        </td>
        <td style={{ padding: '14px 16px', fontSize: 13, color: '#94a3b8', whiteSpace: 'nowrap' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 6 }}>schedule</span>
          {lastSync}
        </td>
        <td style={{ padding: '14px 16px' }}>
          <button
            onClick={(e) => { e.stopPropagation(); onToggle() }}
            style={{
              background: 'rgba(99,102,241,0.12)',
              border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: 6,
              padding: '4px 10px',
              fontSize: 12,
              color: '#818cf8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>history</span>
            {logs.length > 0 ? logs.length : 'Ver'}
          </button>
        </td>
      </tr>

      {isExpanded && (
        <tr>
          <td colSpan={5} style={{ padding: 0, background: 'rgba(15,23,42,0.3)' }}>
            <div style={{ padding: '16px 20px 20px 44px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 12
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#6366f1' }}>receipt_long</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0' }}>
                  Logs de sincronización recientes
                </span>
              </div>
              {logs.length === 0 ? (
                <div style={{ color: '#64748b', fontSize: 13, padding: '12px 0' }}>
                  No hay logs de sincronización disponibles.
                </div>
              ) : (
                <div style={{ borderRadius: 8, border: '1px solid rgba(100,116,139,0.15)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        {['Estado', 'Detalle', 'Registros', 'Fecha'].map((h) => (
                          <th key={h} style={{
                            textAlign: 'left',
                            padding: '10px 14px',
                            fontSize: 11,
                            fontWeight: 600,
                            color: '#94a3b8',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            background: 'rgba(15,23,42,0.5)',
                            borderBottom: '1px solid rgba(100,116,139,0.12)'
                          }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {logs.slice(0, 8).map((log, i) => {
                        const ls = LOG_STATUS[log.status] || { label: log.status || 'Desconocido', color: '#94a3b8' }
                        return (
                          <tr key={i} style={{ borderBottom: '1px solid rgba(100,116,139,0.06)' }}>
                            <td style={{ padding: '10px 14px' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 10px',
                                borderRadius: 12,
                                fontSize: 11,
                                fontWeight: 600,
                                background: `${ls.color}18`,
                                color: ls.color
                              }}>
                                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                                  {log.status === 'success' ? 'check_circle' : log.status === 'error' ? 'cancel' : 'warning'}
                                </span>
                                {ls.label}
                              </span>
                            </td>
                            <td style={{ padding: '10px 14px', fontSize: 12, color: '#cbd5e1', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {log.detail || log.message || '—'}
                            </td>
                            <td style={{ padding: '10px 14px', fontSize: 12, color: '#94a3b8', textAlign: 'center' }}>
                              {log.records ?? log.recordCount ?? '—'}
                            </td>
                            <td style={{ padding: '10px 14px', fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                              {log.date
                                ? new Date(log.date).toLocaleString('es-AR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                                : '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
