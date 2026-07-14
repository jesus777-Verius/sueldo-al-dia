import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const typeConfig = {
  auth:     { icon: 'fingerprint', color: '#8b5cf6', bg: '#f5f3ff', label: 'Autenticación' },
  config:   { icon: 'tune',        color: '#f97316', bg: '#fff7ed', label: 'Configuración' },
  employee: { icon: 'person_add',  color: '#10b981', bg: '#ecfdf5', label: 'Empleados' },
  sync:     { icon: 'sync',        color: '#06b6d4', bg: '#ecfeff', label: 'Sincronización' },
  report:   { icon: 'description', color: '#f59e0b', bg: '#fefce8', label: 'Reportes' },
  support:  { icon: 'support_agent', color: '#ec4899', bg: '#fdf2f8', label: 'Soporte' },
  payment:  { icon: 'payments',    color: '#ef4444', bg: '#fef2f2', label: 'Pagos' },
}

const typeFilter = ['all', ...Object.keys(typeConfig)]

function Auditoria() {
  const { user } = useAuth()
  const [logEntries, setLogEntries] = useState([])
  const [loadError, setLoadError] = useState('')
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!user?.companyId) return
    api.get(`/companies/${user.companyId}/audit`).then(r => setLogEntries(r.data)).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }, [user?.companyId])

  const filtered = logEntries.filter(e => {
    if (filter !== 'all' && e.type !== filter) return false
    if (search && !e.action.toLowerCase().includes(search.toLowerCase()) && !e.user.toLowerCase().includes(search.toLowerCase()) && !e.detail.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div>
      <div className="dash-page-header">
        <h1>Bitácora de Actividad</h1>
        <p className="dash-page-sub">Registro detallado de todas las acciones realizadas en el panel</p>
      </div>

      {loadError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{loadError}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #8b5cf6, #a78bfa)' }}>
              <span className="material-symbols-outlined">history</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Eventos registrados</span>
            <span className="kpi-value">{logEntries.length}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #10b981, #34d399)' }}>
              <span className="material-symbols-outlined">person</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Usuarios activos</span>
            <span className="kpi-value">{new Set(logEntries.map(e => e.user)).size}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #f97316, #fb923c)' }}>
              <span className="material-symbols-outlined">today</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Eventos hoy</span>
            <span className="kpi-value">{logEntries.filter(e => e.time?.includes('Hoy')).length}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #06b6d4, #22d3ee)' }}>
              <span className="material-symbols-outlined">sync</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Sincronizaciones</span>
            <span className="kpi-value">{logEntries.filter(e => e.type === 'sync').length}</span>
          </div>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <div className="audit-chips">
            {typeFilter.map(t => (
              <button key={t} className={`chip ${filter === t ? 'active' : ''}`} onClick={() => setFilter(t)}>
                {t === 'all' ? 'Todos' : typeConfig[t].label}
                <span className="chip-count">{t === 'all' ? logEntries.length : logEntries.filter(e => e.type === t).length}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="dash-search">
          <span className="material-symbols-outlined search-icon">search</span>
          <input type="text" placeholder="Buscar en bitácora..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Registro de actividad</h2>
          <span className="dash-card-badge">{filtered.length} eventos</span>
        </div>
        <div className="audit-feed">
          {filtered.map(entry => {
            const cfg = typeConfig[entry.type]
            return (
              <div key={entry.id} className="audit-feed-item" onClick={() => setSelected(entry)}>
                <div className="af-icon" style={{ background: cfg.bg, color: cfg.color }}>
                  <span className="material-symbols-outlined">{cfg.icon}</span>
                </div>
                <div className="af-body">
                  <div className="af-head">
                    <strong>{entry.user}</strong>
                    <span className="af-action">{entry.action}</span>
                  </div>
                  <p className="af-detail">{entry.detail}</p>
                </div>
                <span className="af-time">{entry.time}</span>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div className="dash-empty">
              <span className="material-symbols-outlined">search_off</span>
              <p>No se encontraron eventos para este filtro</p>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-left">
                <div className="af-icon" style={{ background: typeConfig[selected.type].bg, color: typeConfig[selected.type].color }}>
                  <span className="material-symbols-outlined">{typeConfig[selected.type].icon}</span>
                </div>
                <div>
                  <h3>{selected.action}</h3>
                  <span className="modal-sub">por {selected.user}</span>
                </div>
              </div>
              <button className="modal-close" onClick={() => setSelected(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="audit-detail-grid">
                <div className="adg-item">
                  <span className="adg-label">Tipo de evento</span>
                  <strong>{typeConfig[selected.type].label}</strong>
                </div>
                <div className="adg-item">
                  <span className="adg-label">Fecha y hora</span>
                  <strong>{selected.time}</strong>
                </div>
                <div className="adg-item">
                  <span className="adg-label">Usuario</span>
                  <strong>{selected.user}</strong>
                </div>
                <div className="adg-item">
                  <span className="adg-label">Detalle</span>
                  <strong>{selected.detail}</strong>
                </div>
                {selected.ip && (
                  <div className="adg-item">
                    <span className="adg-label">Dirección IP</span>
                    <strong>{selected.ip}</strong>
                  </div>
                )}
                {selected.device && (
                  <div className="adg-item">
                    <span className="adg-label">Dispositivo</span>
                    <strong>{selected.device}</strong>
                  </div>
                )}
                {selected.oldVal && (
                  <div className="adg-item">
                    <span className="adg-label">Valor anterior</span>
                    <strong>{selected.oldVal}</strong>
                  </div>
                )}
                {selected.newVal && (
                  <div className="adg-item">
                    <span className="adg-label">Valor nuevo</span>
                    <strong>{selected.newVal}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Auditoria
