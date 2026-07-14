import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { StatCard } from '../../components/charts/StatCard'
import { BarChart, DonutChart, ProgressBar, GaugeRing } from '../../components/charts/Charts'

const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem' }
const card = { background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem', boxShadow: '0 1px 3px rgba(249,115,22,0.06)' }
const cardTitle = { display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }
const STATUS_COLORS = { Pagado: '#16a34a', Pendiente: '#f59e0b', Rechazado: '#dc2626', Conciliado: '#0284c7', Aprobado: '#8b5cf6' }
const AUDIT_ICONS = { auth: 'login', payment: 'payments', config: 'settings', empleado: 'person', company: 'apartment', security: 'shield' }

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function AdminHome() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({})
  const [recent, setRecent] = useState([])
  const [topCompanies, setTopCompanies] = useState([])
  const [topOperators, setTopOperators] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [audit, setAudit] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchAll = () => {
    setError('')
    setLoading(true)
    Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/analytics'),
      api.get('/admin/audit').catch(() => ({ data: [] })),
    ]).then(([dash, ana, aud]) => {
      setStats(dash.data.stats || {})
      setRecent(dash.data.recentTransactions || [])
      setTopCompanies(dash.data.topCompanies || [])
      setTopOperators(dash.data.topOperators || [])
      setAnalytics(ana.data)
      setAudit(Array.isArray(aud.data) ? aud.data.slice(0, 8) : [])
    }).catch(err => {
      setError(err.response?.data?.error || 'No se pudo cargar el panel de administración. Verifica el servidor.')
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchAll() }, [])

  const monthly = analytics?.monthly || []
  const totals = analytics?.totals || {}
  const funds = analytics?.fundTotals || {}
  const advSpark = monthly.map(m => m.advances)
  const commSpark = monthly.map(m => m.commissions)
  const maxCompany = Math.max(...topCompanies.map(c => c.total || 0), 1)
  const maxOps = Math.max(...topOperators.map(o => o.operations || 0), 1)

  const donutStatus = (analytics?.byStatus || []).map(s => ({ label: s.status, value: s.count, color: STATUS_COLORS[s.status] || '#fb923c' }))
  const donutMethod = (analytics?.byMethod || []).map(m => ({ label: m.method, value: m.count }))

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Centro de Comando</h1>
          <p className="dash-page-sub">Vista general de toda la plataforma en tiempo real</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/transacciones')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>receipt_long</span>
            Transacciones
          </button>
          <button className="btn btn-primary btn-sm" onClick={fetchAll}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div style={errorBanner}>
          {error}{' '}
          <button className="btn btn-sm btn-outline" style={{ marginLeft: 8, borderColor: '#dc2626', color: '#dc2626' }} onClick={fetchAll}>Reintentar</button>
        </div>
      )}

      {/* KPIs con tendencia y sparkline */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 16 }}>
        <StatCard icon="apartment" label="Empresas activas" loading={loading}
          value={stats.activeCompanies ?? 0} sub={`${stats.totalCompanies ?? 0} registradas en total`} accent="#f97316" />
        <StatCard icon="groups" label="Empleados en plataforma" loading={loading}
          value={(stats.totalEmployees ?? 0).toLocaleString()} sub={`${analytics?.adoptionRate ?? 0}% usa el beneficio`} accent="#ea580c" />
        <StatCard icon="payments" label="Volumen de adelantos" loading={loading}
          value={fmtMoney(totals.advances)} spark={advSpark} accent="#f97316" />
        <StatCard icon="savings" label="Ingresos por comisiones" loading={loading}
          value={fmtMoney(totals.commissions)} spark={commSpark} accent="#16a34a" />
      </div>

      {/* Gráfico principal + salud de la plataforma */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>bar_chart</span>Adelantos y comisiones por mes</h2>
          <BarChart data={monthly} keys={['advances', 'commissions']}
            labels={{ advances: 'Adelantos', commissions: 'Comisiones' }} height={210}
            formatValue={fmtMoney} />
        </div>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>monitoring</span>Salud de la plataforma</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
            <GaugeRing value={analytics?.adoptionRate ?? 0} label="Adopción del beneficio" />
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <HealthRow icon="account_balance" label="Fondos en garantía" value={fmtMoney(funds.balance)} />
              <HealthRow icon="lock" label="Comprometido" value={fmtMoney(funds.committed)} />
              <HealthRow icon="check_circle" label="Disponible" value={fmtMoney(funds.available)} good />
              <HealthRow icon="confirmation_number" label="Tickets abiertos" value={analytics?.openTickets ?? 0} warn={(analytics?.openTickets ?? 0) > 0} />
              <HealthRow icon="schedule" label="Transacciones pendientes" value={stats.pendingTransactions ?? 0} warn={(stats.pendingTransactions ?? 0) > 0} />
            </div>
          </div>
        </div>
      </div>

      {/* Distribuciones donut */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>donut_large</span>Transacciones por estado</h2>
          <DonutChart data={donutStatus} centerValue={stats.totalTransactions ?? 0} centerLabel="Total" />
        </div>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>account_balance_wallet</span>Métodos de pago</h2>
          <DonutChart data={donutMethod} centerValue={totals.paidCount ?? 0} centerLabel="Pagadas" />
        </div>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>insights</span>Indicadores clave</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <MiniStat label="Ticket promedio" value={fmtMoney(totals.avgTransaction)} icon="receipt" />
            <MiniStat label="Operadores activos" value={stats.totalOperators ?? 0} icon="support_agent" />
            <MiniStat label="Comisión configurada" value={`${analytics?.commissionPct ?? 1}%`} icon="percent" />
            <MiniStat label="Empresas por aprobar" value={analytics?.byCompanyStatus?.pendiente ?? 0} icon="pending_actions" warn={(analytics?.byCompanyStatus?.pendiente ?? 0) > 0} />
          </div>
        </div>
      </div>

      {/* Rankings con barras de progreso */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 16 }}>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>leaderboard</span>Empresas con mayor uso</h2>
          {topCompanies.length === 0 ? <EmptyState icon="apartment" text="Aún no hay empresas con transacciones." /> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {topCompanies.map((c, i) => (
                <div key={c.id || i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: '0.85rem' }}>
                    <span style={{ color: '#431407', fontWeight: 600 }}>
                      <span style={{ color: '#f97316', marginRight: 6 }}>{i + 1}.</span>{c.name}
                    </span>
                    <span style={{ color: '#9a3412', fontWeight: 700 }}>{fmtMoney(c.total)}</span>
                  </div>
                  <ProgressBar value={c.total} max={maxCompany} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>workspace_premium</span>Rendimiento de operadores</h2>
          {topOperators.length === 0 ? <EmptyState icon="support_agent" text="Aún no hay actividad de operadores." /> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {topOperators.map((o, i) => (
                <div key={o.id || i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: '0.85rem' }}>
                    <span style={{ color: '#431407', fontWeight: 600 }}>
                      <span style={{ color: '#f97316', marginRight: 6 }}>{i + 1}.</span>{o.name}
                    </span>
                    <span style={{ color: '#9a3412', fontWeight: 700 }}>{o.operations} ops</span>
                  </div>
                  <ProgressBar value={o.operations} max={maxOps} color="#ea580c" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transacciones recientes + feed de actividad */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ ...cardTitle, margin: 0 }}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>receipt_long</span>Transacciones recientes</h2>
            <button className="btn btn-sm btn-outline" onClick={() => navigate('/admin/transacciones')}>Ver todas</button>
          </div>
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead><tr><th>Fecha</th><th>Empresa</th><th>Empleado</th><th>Monto</th><th>Operador</th><th>Estado</th></tr></thead>
              <tbody>
                {recent.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: '#c2410c' }}>No hay transacciones recientes.</td></tr>
                ) : recent.slice(0, 7).map((t, i) => (
                  <tr key={t.id || i}>
                    <td>{t.date}</td>
                    <td>{t.company}</td>
                    <td><span className="emp-name">{t.employee}</span></td>
                    <td className="td-monto">{fmtMoney(t.amount)}</td>
                    <td>{t.operator}</td>
                    <td><span className={`status-badge ${t.status === 'Pagado' ? 'success' : t.status === 'Rechazado' ? 'error' : 'warning'}`}>{t.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>history</span>Actividad reciente</h2>
          {audit.length === 0 ? <EmptyState icon="history" text="Sin actividad registrada." /> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {audit.map((a, i) => (
                <div key={a.id || i} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: i < audit.length - 1 ? '1px solid #fff7ed' : 'none' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 9, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span className="material-symbols-outlined" style={{ color: '#f97316', fontSize: 18 }}>{AUDIT_ICONS[a.type] || 'bolt'}</span>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.82rem', color: '#431407', fontWeight: 600 }}>{a.action}</div>
                    <div style={{ fontSize: '0.72rem', color: '#9a3412', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.detail}</div>
                    <div style={{ fontSize: '0.68rem', color: '#c2410c', marginTop: 1 }}>{a.date} · {a.time}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function HealthRow({ icon, label, value, good, warn }) {
  const color = good ? '#16a34a' : warn ? '#dc2626' : '#9a3412'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem' }}>
      <span className="material-symbols-outlined" style={{ color: '#f97316', fontSize: 18 }}>{icon}</span>
      <span style={{ color: '#9a3412', flex: 1 }}>{label}</span>
      <span style={{ color, fontWeight: 700 }}>{value}</span>
    </div>
  )
}

function MiniStat({ label, value, icon, warn }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 36, height: 36, borderRadius: 10, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="material-symbols-outlined" style={{ color: warn ? '#dc2626' : '#f97316', fontSize: 20 }}>{icon}</span>
      </div>
      <div>
        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#431407' }}>{value}</div>
        <div style={{ fontSize: '0.74rem', color: '#9a3412' }}>{label}</div>
      </div>
    </div>
  )
}

function EmptyState({ icon, text }) {
  return (
    <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#c2410c', fontSize: '0.88rem' }}>
      <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem', display: 'block', marginBottom: 6 }}>{icon}</span>
      {text}
    </div>
  )
}

export default AdminHome
