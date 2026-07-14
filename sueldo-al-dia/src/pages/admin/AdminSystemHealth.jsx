import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const card = { background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem', boxShadow: '0 1px 3px rgba(249,115,22,0.06)' }
const cardTitle = { display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }
const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem' }

function AdminSystemHealth() {
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [lastRefresh, setLastRefresh] = useState(null)

  const fetchHealth = () => {
    setError('')
    setLoading(true)
    api.get('/admin/health')
      .then(res => {
        setHealth(res.data)
        setLastRefresh(new Date())
      })
      .catch(err => {
        const msg = err.response?.data?.error || 'No se pudo cargar el estado del servidor.'
        setError(msg)
        setToast({ type: 'error', msg })
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchHealth() }, [])

  const uptime = health?.uptime ?? null
  const memory = health?.memory ?? {}
  const nodeVersion = health?.nodeVersion ?? health?.node_version ?? '—'
  const dbStatus = health?.dbStatus ?? health?.db_status ?? 'unknown'
  const dbStats = health?.dbStats ?? health?.db_stats ?? {}
  const lastActivity = health?.lastActivity ?? health?.last_activity ?? {}
  const recentErrors = health?.recentErrors ?? health?.recent_errors ?? []

  const formatUptime = (seconds) => {
    if (!seconds && seconds !== 0) return '—'
    const d = Math.floor(seconds / 86400)
    const h = Math.floor((seconds % 86400) / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    const parts = []
    if (d > 0) parts.push(`${d}d`)
    if (h > 0) parts.push(`${h}h`)
    if (m > 0) parts.push(`${m}m`)
    parts.push(`${s}s`)
    return parts.join(' ')
  }

  const formatBytes = (bytes) => {
    if (!bytes && bytes !== 0) return '—'
    const mb = bytes / (1024 * 1024)
    return `${mb.toFixed(1)} MB`
  }

  const formatBytesGB = (bytes) => {
    if (!bytes && bytes !== 0) return '—'
    const gb = bytes / (1024 * 1024 * 1024)
    if (gb >= 1) return `${gb.toFixed(2)} GB`
    return formatBytes(bytes)
  }

  const getDbStatusBadge = (status) => {
    const s = String(status).toLowerCase()
    if (s === 'connected' || s === 'online' || s === 'ok' || s === 'healthy') {
      return <span className="status-badge" style={{ background: '#dcfce7', color: '#166534' }}>Conectada</span>
    }
    if (s === 'disconnected' || s === 'offline' || s === 'error' || s === 'unhealthy') {
      return <span className="status-badge" style={{ background: '#fee2e2', color: '#991b1b' }}>Desconectada</span>
    }
    return <span className="status-badge" style={{ background: '#fef3c7', color: '#92400e' }}>{status}</span>
  }

  const getHealthBadge = () => {
    if (error) return <span className="status-badge" style={{ background: '#fee2e2', color: '#991b1b' }}>Caído</span>
    const s = String(dbStatus).toLowerCase()
    if (s === 'connected' || s === 'online' || s === 'ok' || s === 'healthy') {
      return <span className="status-badge" style={{ background: '#dcfce7', color: '#166534' }}>Saludable</span>
    }
    return <span className="status-badge" style={{ background: '#fef3c7', color: '#92400e' }}>Advertencia</span>
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    const d = new Date(dateStr)
    return d.toLocaleDateString('es-PE', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    })
  }

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.msg} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1>System Health Monitoring</h1>
          <p className="dash-page-sub">Estado y métricas del servidor en tiempo real</p>
        </div>
        <div className="dash-header-actions">
          {lastRefresh && (
            <span style={{ fontSize: '0.78rem', color: '#9a3412', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>schedule</span>
              {formatDate(lastRefresh.toISOString())}
            </span>
          )}
          <button className="btn btn-primary btn-sm" onClick={fetchHealth} disabled={loading}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, animation: loading ? 'spin 1s linear infinite' : 'none' }}>refresh</span>
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div style={errorBanner}>
          {error}{' '}
          <button className="btn btn-sm btn-outline" style={{ marginLeft: 8, borderColor: '#dc2626', color: '#dc2626' }} onClick={fetchHealth}>Reintentar</button>
        </div>
      )}

      {loading && !health ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{ ...card, minHeight: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: 28, animation: 'spin 1.2s linear infinite' }}>progress_activity</span>
            </div>
          ))}
        </div>
      ) : health ? (
        <>
          {/* Status Overview */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
            <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#16a34a' }}>monitor_heart</span>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Estado General</div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{getHealthBadge()}</div>
              </div>
            </div>

            <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#f97316' }}>schedule</span>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Uptime</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#431407' }}>{formatUptime(uptime)}</div>
              </div>
            </div>

            <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#7c3aed' }}>code</span>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Node.js</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#431407', fontFamily: 'monospace' }}>{nodeVersion}</div>
              </div>
            </div>

            <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#2563eb' }}>database</span>
              </div>
              <div>
                <div style={{ fontSize: 13, color: '#6b7280' }}>Estado BD</div>
                <div style={{ marginTop: 4 }}>{getDbStatusBadge(dbStatus)}</div>
              </div>
            </div>
          </div>

          {/* Memory Info */}
          <div style={{ ...card, marginBottom: 16 }}>
            <h2 style={cardTitle}>
              <span className="material-symbols-outlined" style={{ color: '#f97316' }}>memory</span>
              Memoria del Sistema
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#f97316' }}>dns</span>
                  Memoria Total
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#431407' }}>{formatBytesGB(memory.total)}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#ea580c' }}>memory_alt</span>
                  Memoria Usada (RSS)
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#ea580c' }}>{formatBytesGB(memory.rss)}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#0891b2' }}>heap</span>
                  Heap Usado
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#0891b2' }}>{formatBytesGB(memory.heapUsed)}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#7c3aed' }}>grid_view</span>
                  Heap Total
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#7c3aed' }}>{formatBytesGB(memory.heapTotal)}</div>
              </div>
              {memory.external != null && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#d97706' }}>extension</span>
                    External
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#d97706' }}>{formatBytesGB(memory.external)}</div>
                </div>
              )}
              {memory.arrayBuffers != null && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#6366f1' }}>buffer</span>
                    Array Buffers
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#6366f1' }}>{formatBytesGB(memory.arrayBuffers)}</div>
                </div>
              )}
            </div>
          </div>

          {/* Database Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
            <div style={card}>
              <h2 style={cardTitle}>
                <span className="material-symbols-outlined" style={{ color: '#f97316' }}>database</span>
                Estadísticas de Base de Datos
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 16, background: '#fff7ed', borderRadius: 12 }}>
                  <span className="material-symbols-outlined" style={{ color: '#f97316', fontSize: 22 }}>apartment</span>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#431407' }}>{(dbStats.totalEmpresas ?? dbStats.total_empresas ?? 0).toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: '#9a3412', fontWeight: 600 }}>Empresas</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 16, background: '#fff7ed', borderRadius: 12 }}>
                  <span className="material-symbols-outlined" style={{ color: '#ea580c', fontSize: 22 }}>groups</span>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#431407' }}>{(dbStats.totalEmpleados ?? dbStats.total_empleados ?? 0).toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: '#9a3412', fontWeight: 600 }}>Empleados</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 16, background: '#fff7ed', borderRadius: 12 }}>
                  <span className="material-symbols-outlined" style={{ color: '#7c3aed', fontSize: 22 }}>person</span>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#431407' }}>{(dbStats.totalUsuarios ?? dbStats.total_usuarios ?? 0).toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: '#9a3412', fontWeight: 600 }}>Usuarios</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 16, background: '#fff7ed', borderRadius: 12 }}>
                  <span className="material-symbols-outlined" style={{ color: '#2563eb', fontSize: 22 }}>receipt_long</span>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#431407' }}>{(dbStats.totalTransacciones ?? dbStats.total_transacciones ?? 0).toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: '#9a3412', fontWeight: 600 }}>Transacciones</div>
                </div>
              </div>
            </div>

            <div style={card}>
              <h2 style={cardTitle}>
                <span className="material-symbols-outlined" style={{ color: '#f97316' }}>storage</span>
                Estado de la BD
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '0.5rem 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: dbStatus === 'connected' || dbStatus === 'online' || dbStatus === 'ok' ? '#dcfce7' : '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="material-symbols-outlined" style={{ color: dbStatus === 'connected' || dbStatus === 'online' || dbStatus === 'ok' ? '#16a34a' : '#dc2626', fontSize: 22 }}>
                      {dbStatus === 'connected' || dbStatus === 'online' || dbStatus === 'ok' ? 'check_circle' : 'error'}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#431407' }}>Conexión</div>
                    <div style={{ fontSize: 12, color: '#9a3412' }}>{String(dbStatus).toUpperCase()}</div>
                  </div>
                </div>
                {dbStats.latency != null && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: '#6b7280' }}>Latencia</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: dbStats.latency < 50 ? '#16a34a' : dbStats.latency < 200 ? '#d97706' : '#dc2626' }}>
                      {dbStats.latency}ms
                    </span>
                  </div>
                )}
                {dbStats.size != null && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: '#6b7280' }}>Tamaño</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#431407' }}>{dbStats.size}</span>
                  </div>
                )}
                {dbStats.collections != null && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: '#6b7280' }}>Colecciones</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#431407' }}>{dbStats.collections}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Last Activity + Errors */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={card}>
              <h2 style={cardTitle}>
                <span className="material-symbols-outlined" style={{ color: '#f97316' }}>history</span>
                Última Actividad
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#fff7ed', borderRadius: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span className="material-symbols-outlined" style={{ color: '#16a34a', fontSize: 20 }}>receipt_long</span>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 12, color: '#9a3412' }}>Última transacción</div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#431407' }}>
                      {lastActivity.lastTransaction?.description || lastActivity.last_transaction?.description || 'Sin actividad'}
                    </div>
                    <div style={{ fontSize: 11, color: '#c2410c' }}>
                      {formatDate(lastActivity.lastTransaction?.date || lastActivity.last_transaction?.date)}
                    </div>
                  </div>
                </div>

                {lastActivity.lastLogin && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#fff7ed', borderRadius: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span className="material-symbols-outlined" style={{ color: '#2563eb', fontSize: 20 }}>login</span>
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 12, color: '#9a3412' }}>Último login</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#431407' }}>{lastActivity.lastLogin.user || '—'}</div>
                      <div style={{ fontSize: 11, color: '#c2410c' }}>{formatDate(lastActivity.lastLogin.date)}</div>
                    </div>
                  </div>
                )}

                {lastActivity.lastUserCreated && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#fff7ed', borderRadius: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span className="material-symbols-outlined" style={{ color: '#7c3aed', fontSize: 20 }}>person_add</span>
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 12, color: '#9a3412' }}>Último usuario creado</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#431407' }}>{lastActivity.lastUserCreated.name || '—'}</div>
                      <div style={{ fontSize: 11, color: '#c2410c' }}>{formatDate(lastActivity.lastUserCreated.date)}</div>
                    </div>
                  </div>
                )}

                {!lastActivity.lastTransaction && !lastActivity.last_transaction && !lastActivity.lastLogin && !lastActivity.lastUserCreated && (
                  <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#c2410c', fontSize: '0.88rem' }}>
                    <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem', display: 'block', marginBottom: 6 }}>hourglass_empty</span>
                    No hay actividad registrada recientemente.
                  </div>
                )}
              </div>
            </div>

            <div style={card}>
              <h2 style={cardTitle}>
                <span className="material-symbols-outlined" style={{ color: '#dc2626' }}>bug_report</span>
                Errores Recientes
              </h2>
              {recentErrors.length === 0 ? (
                <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#c2410c', fontSize: '0.88rem' }}>
                  <span className="material-symbols-outlined" style={{ color: '#16a34a', fontSize: '2rem', display: 'block', marginBottom: 6 }}>check_circle</span>
                  No hay errores recientes. Todo funciona correctamente.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
                  {recentErrors.map((err, i) => (
                    <div key={i} style={{
                      padding: '10px 14px', background: i === 0 ? '#fef2f2' : '#fff7ed',
                      borderRadius: 10, border: i === 0 ? '1px solid #fecaca' : '1px solid #ffedd5'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#dc2626' }}>error</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#991b1b' }}>
                          {err.message || err.mensaje || 'Error desconocido'}
                        </span>
                      </div>
                      {err.stack && (
                        <div style={{ fontSize: 11, color: '#9a3412', fontFamily: 'monospace', wordBreak: 'break-all', maxHeight: 48, overflow: 'hidden' }}>
                          {err.stack}
                        </div>
                      )}
                      <div style={{ fontSize: 11, color: '#c2410c', marginTop: 4 }}>
                        {formatDate(err.timestamp || err.date || err.fecha)}
                        {err.endpoint && <span style={{ marginLeft: 8, fontFamily: 'monospace' }}>{err.endpoint}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

export default AdminSystemHealth
