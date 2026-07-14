import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

function FondoGarantia() {
  const { user } = useAuth()
  const [showRecarga, setShowRecarga] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [montoRecarga, setMontoRecarga] = useState('')
  const [search, setSearch] = useState('')
  const [fundInfo, setFundInfo] = useState(null)
  const [movements, setMovements] = useState([])
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    if (!user?.companyId) return
    const cid = user.companyId
    api.get(`/companies/${cid}/fund`).then(r => setFundInfo(r.data)).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
    api.get(`/companies/${cid}/fund/movements`).then(r => setMovements(r.data)).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }, [user?.companyId])

  const saldo = fundInfo?.saldo ?? fundInfo?.balance ?? 0
  const comprometido = fundInfo?.comprometido ?? 0
  const disponible = fundInfo?.disponible ?? saldo
  const utilizacion = comprometido ? Math.round((comprometido - saldo) / comprometido * 100) : 0
  const pendientes = fundInfo?.pendientes ?? 0

  const filteredAll = movements.filter(m =>
    !search || m.concepto.toLowerCase().includes(search.toLowerCase()) || m.tipo.toLowerCase().includes(search.toLowerCase())
  )
  const filtered = showAll ? filteredAll : filteredAll.slice(0, 5)

  const handleDeposit = () => {
    if (!montoRecarga || !user?.companyId) return
    const cid = user.companyId
    api.post(`/companies/${cid}/fund/deposit`, { amount: parseFloat(montoRecarga), concept: 'Recarga manual' })
      .then(() => {
        setShowRecarga(false)
        setMontoRecarga('')
        return Promise.all([
          api.get(`/companies/${cid}/fund`),
          api.get(`/companies/${cid}/fund/movements`),
        ])
      })
      .then(([f, m]) => { setFundInfo(f.data); setMovements(m.data) })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Fondo de Garantía</h1>
          <p className="dash-page-sub">Gestiona el depósito de garantía que respalda los adelantos de nómina</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowRecarga(true)}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add_circle</span>
            Recargar fondo
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => setShowAll(v => !v)}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>history</span>
            {showAll ? 'Ver menos' : 'Historial completo'}
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>account_balance</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${saldo.toLocaleString()}.00</span>
            <span className="kpi-label">Saldo del fondo</span>
            <span className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              +5% este mes
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#2563eb' }}>lock</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${comprometido.toLocaleString()}.00</span>
            <span className="kpi-label">Fondo comprometido</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>percent</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{utilizacion}%</span>
            <span className="kpi-label">Utilización</span>
            <span className="kpi-trend down">
              <span className="material-symbols-outlined">trending_down</span>
              -2% vs ayer
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fee2e2, #fecaca)' }}>
            <span className="material-symbols-outlined" style={{ color: '#dc2626' }}>payments</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${pendientes.toLocaleString()}.00</span>
            <span className="kpi-label">Adelantos pendientes</span>
          </div>
        </div>
      </div>

      <div className="fund-status-card">
        <div className="fund-status-info">
          <div className="fund-status-text">
            <h3>Estado del fondo</h3>
            <p>El fondo de garantía respalda todos los adelantos realizados por tus empleados. Mantén un saldo suficiente para evitar interrupciones.</p>
          </div>
          <div className="fund-status-ring">
            <svg viewBox="0 0 120 120" className="fund-ring-svg">
              <circle cx="60" cy="60" r="54" fill="none" stroke="#f1f5f9" strokeWidth="10" />
              <circle cx="60" cy="60" r="54" fill="none" stroke={utilizacion > 90 ? '#ef4444' : '#f97316'} strokeWidth="10"
                strokeDasharray={`${(utilizacion / 100) * 339.292} 339.292`}
                strokeLinecap="round"
                transform="rotate(-90, 60, 60)"
              />
              <text x="60" y="55" textAnchor="middle" className="fund-ring-pct">{utilizacion}%</text>
              <text x="60" y="72" textAnchor="middle" className="fund-ring-label">usado</text>
            </svg>
          </div>
        </div>
        <div className="fund-bar-section">
          <div className="fund-bar-header">
            <span>${(comprometido - saldo).toLocaleString()} utilizado de ${comprometido.toLocaleString()}</span>
            <span>${disponible.toLocaleString()} disponible</span>
          </div>
          <div className="fund-bar">
            <div className="fund-bar-fill" style={{ width: `${utilizacion}%`, background: utilizacion > 90 ? '#ef4444' : '#f97316' }} />
          </div>
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Recargar fondo</h2>
            <span className="dash-card-badge">Depósito directo</span>
          </div>
          <p className="dash-card-desc">Aumenta el saldo del fondo de garantía para habilitar más adelantos a tus empleados.</p>
          {!showRecarga ? (
            <div className="recarga-placeholder">
              <span className="material-symbols-outlined" style={{ fontSize: 40, color: '#cbd5e1' }}>add_circle</span>
              <p>Haz clic en "Recargar fondo" para agregar saldo</p>
              <button className="btn btn-primary" onClick={() => setShowRecarga(true)}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add_circle</span>
                Recargar fondo
              </button>
            </div>
          ) : (
            <div className="recarga-form">
              <div className="auth-field">
                <label>Monto a recargar (USD)</label>
                <div className="input-wrap" style={{ marginTop: 4 }}>
                  <span className="material-symbols-outlined input-icon">attach_money</span>
                  <input type="number" value={montoRecarga} onChange={e => setMontoRecarga(e.target.value)} placeholder="0.00" min={100} />
                </div>
              </div>
              <div className="recarga-actions">
                <button className="btn btn-primary" onClick={handleDeposit}>Confirmar recarga</button>
                <button className="btn btn-outline" onClick={() => { setShowRecarga(false); setMontoRecarga('') }}>Cancelar</button>
              </div>
            </div>
          )}
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Alertas del fondo</h2>
            <span className="dash-card-badge">2 activas</span>
          </div>
          <div className="alert-list">
            <div className="alert-item warning">
              <span className="material-symbols-outlined" style={{ color: '#d97706', fontSize: 22 }}>warning</span>
              <div>
                <strong>Saldo por debajo del mínimo</strong>
                <p>El fondo ha alcanzado el {utilizacion}% de utilización. Se recomienda recargar.</p>
              </div>
            </div>
            <div className="alert-item info">
              <span className="material-symbols-outlined" style={{ color: '#0284c7', fontSize: 22 }}>info</span>
              <div>
                <strong>Próximo corte quincenal</strong>
                <p>Faltan 11 días para el corte. Ajusta el fondo antes del 15 de julio.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Historial de movimientos</h2>
          <div className="dash-header-right">
            <div className="dash-search" style={{ width: 220 }}>
              <span className="material-symbols-outlined dash-search-icon">search</span>
              <input type="text" placeholder="Buscar en movimientos..." value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%' }} />
              {search && <button className="dash-search-clear" onClick={() => setSearch('')}><span className="material-symbols-outlined">close</span></button>}
            </div>
          </div>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Concepto</th>
                <th>Monto</th>
                <th>Saldo resultante</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, i) => (
                <tr key={i}>
                  <td className="td-hora">{m.date}</td>
                  <td>
                    <span className="mov-type-badge" style={{ background: `${m.color}15`, color: m.color }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>{m.icon}</span>
                      {m.tipo}
                    </span>
                  </td>
                  <td>{m.concepto}</td>
                  <td className="td-monto" style={{ color: m.monto > 0 ? '#059669' : '#ef4444' }}>
                    {m.monto > 0 ? '+' : ''}{m.monto.toLocaleString()}.00
                  </td>
                  <td className="td-monto">${m.saldo.toLocaleString()}.00</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredAll.length > 5 && (
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <button className="btn btn-outline btn-sm" onClick={() => setShowAll(v => !v)}>
              {showAll ? 'Ver menos' : `Ver historial completo (${filteredAll.length})`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default FondoGarantia
