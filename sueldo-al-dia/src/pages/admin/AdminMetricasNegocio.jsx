import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const card = { background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem', boxShadow: '0 1px 3px rgba(249,115,22,0.06)' }
const cardTitle = { display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }
const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem' }

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function AdminMetricasNegocio() {
  const [metrics, setMetrics] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const fetchMetrics = () => {
    setError('')
    setLoading(true)
    api.get('/admin/business-metrics')
      .then(res => setMetrics(res.data))
      .catch(err => {
        const msg = err.response?.data?.error || 'No se pudieron cargar las métricas de negocio.'
        setError(msg)
        setToast({ type: 'error', msg })
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchMetrics() }, [])

  const mrr = metrics?.mrr ?? 0
  const mrrGrowth = metrics?.mrrGrowth ?? 0
  const churnRate = metrics?.churnRate ?? 0
  const totalCompanies = metrics?.totalCompanies ?? 0
  const totalEmployees = metrics?.totalEmployees ?? 0
  const avgTxPerEmployee = metrics?.avgTxPerEmployee ?? 0
  const avgTxValue = metrics?.avgTxValue ?? 0
  const rejectionRate = metrics?.rejectionRate ?? 0
  const totalTransactions = metrics?.totalTransactions ?? 0
  const monthlyRevenue = metrics?.monthlyRevenue || []
  const topCompanies = metrics?.topCompanies || []
  const companyHealth = metrics?.companyHealth || { active: 0, suspended: 0 }
  const mrrTrend = metrics?.mrrTrend || []

  const maxRevenue = Math.max(...monthlyRevenue.map(m => m.revenue || 0), 1)
  const chartWidth = 720
  const chartHeight = 220
  const barWidth = Math.min(44, (chartWidth - 40) / Math.max(monthlyRevenue.length, 1) - 8)
  const barGap = (chartWidth - 40) / Math.max(monthlyRevenue.length, 1)
  const bottomPadding = 40

  const healthTotal = companyHealth.active + companyHealth.suspended || 1
  const activePct = Math.round((companyHealth.active / healthTotal) * 100)
  const suspendedPct = Math.round((companyHealth.suspended / healthTotal) * 100)

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.msg} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1>Dashboard de Métricas de Negocio</h1>
          <p className="dash-page-sub">Indicadores clave de rendimiento y crecimiento del negocio</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-primary btn-sm" onClick={fetchMetrics}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div style={errorBanner}>
          {error}{' '}
          <button className="btn btn-sm btn-outline" style={{ marginLeft: 8, borderColor: '#dc2626', color: '#dc2626' }} onClick={fetchMetrics}>Reintentar</button>
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{ ...card, minHeight: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: 28, animation: 'spin 1.2s linear infinite' }}>progress_activity</span>
            </div>
          ))}
        </div>
      ) : metrics ? (
        <>
          {/* Row 1: KPIs principales */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
            <KpiCard icon="payments" label="MRR (Ingreso Recurrente Mensual)" value={fmtMoney(mrr)} accent="#f97316" />
            <KpiCard
              icon="trending_up"
              label="Crecimiento MRR %"
              value={`${mrrGrowth >= 0 ? '+' : ''}${Number(mrrGrowth).toFixed(1)}%`}
              accent={mrrGrowth >= 0 ? '#16a34a' : '#dc2626'}
            />
            <KpiCard
              icon="person_remove"
              label="Tasa de Churn"
              value={`${Number(churnRate).toFixed(1)}%`}
              accent={churnRate > 5 ? '#dc2626' : '#16a34a'}
            />
            <KpiCard icon="apartment" label="Total Empresas" value={totalCompanies.toLocaleString()} accent="#ea580c" />
            <KpiCard icon="groups" label="Total Empleados" value={totalEmployees.toLocaleString()} accent="#f97316" />
          </div>

          {/* Row 2: KPIs operativos */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
            <KpiCard icon="sync" label="Prom. Transacciones/Empleado" value={Number(avgTxPerEmployee).toFixed(1)} accent="#f97316" />
            <KpiCard icon="attach_money" label="Valor Promedio Transacción" value={fmtMoney(avgTxValue)} accent="#ea580c" />
            <KpiCard
              icon="block"
              label="Tasa de Rechazo"
              value={`${Number(rejectionRate).toFixed(1)}%`}
              accent={rejectionRate > 10 ? '#dc2626' : '#16a34a'}
            />
            <KpiCard icon="receipt_long" label="Total Transacciones" value={totalTransactions.toLocaleString()} accent="#f97316" />
          </div>

          {/* Revenue Chart */}
          <div style={{ ...card, marginBottom: 16 }}>
            <h2 style={cardTitle}>
              <span className="material-symbols-outlined" style={{ color: '#f97316' }}>bar_chart</span>
              Ingresos Mensuales (Últimos 12 meses)
            </h2>
            {monthlyRevenue.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#c2410c', fontSize: '0.88rem' }}>
                <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem', display: 'block', marginBottom: 6 }}>bar_chart</span>
                No hay datos de ingresos mensuales disponibles.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <svg viewBox={`0 0 ${chartWidth} ${chartHeight + bottomPadding}`} style={{ width: '100%', maxWidth: chartWidth, height: 'auto' }}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f97316" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                  </defs>
                  {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
                    const y = chartHeight - pct * chartHeight
                    const val = Math.round(maxRevenue * pct)
                    return (
                      <g key={i}>
                        <line x1={30} y1={y} x2={chartWidth - 10} y2={y} stroke="#ffedd5" strokeWidth={1} />
                        <text x={26} y={y + 4} textAnchor="end" fill="#9a3412" fontSize={10}>
                          {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                        </text>
                      </g>
                    )
                  })}
                  {monthlyRevenue.map((m, i) => {
                    const barH = maxRevenue > 0 ? (m.revenue / maxRevenue) * chartHeight : 0
                    const x = 35 + i * barGap
                    const y = chartHeight - barH
                    return (
                      <g key={i}>
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barH}
                          fill="url(#barGradient)"
                          rx={4}
                          ry={4}
                        >
                          <title>{`${m.month}: ${fmtMoney(m.revenue)}`}</title>
                        </rect>
                        <text
                          x={x + barWidth / 2}
                          y={chartHeight + 16}
                          textAnchor="middle"
                          fill="#9a3412"
                          fontSize={10}
                          fontWeight={600}
                        >
                          {m.month}
                        </text>
                        <text
                          x={x + barWidth / 2}
                          y={y - 6}
                          textAnchor="middle"
                          fill="#431407"
                          fontSize={9}
                          fontWeight={700}
                        >
                          {fmtMoney(m.revenue)}
                        </text>
                      </g>
                    )
                  })}
                </svg>
              </div>
            )}
          </div>

          {/* Bottom row: Top Companies + Health + MRR Trend */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 16 }}>
            {/* Top Companies by Revenue */}
            <div style={card}>
              <h2 style={cardTitle}>
                <span className="material-symbols-outlined" style={{ color: '#f97316' }}>leaderboard</span>
                Top Empresas por Ingresos
              </h2>
              {topCompanies.length === 0 ? (
                <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#c2410c', fontSize: '0.88rem' }}>
                  <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem', display: 'block', marginBottom: 6 }}>apartment</span>
                  No hay datos de empresas disponibles.
                </div>
              ) : (
                <div className="dash-table-wrapper">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Empresa</th>
                        <th>Sector</th>
                        <th>Ingresos</th>
                        <th>Volumen</th>
                        <th>Transacciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topCompanies.map((c, i) => (
                        <tr key={c.id || i}>
                          <td>
                            <span style={{ color: '#f97316', fontWeight: 700, marginRight: 6 }}>{i + 1}.</span>
                            {c.name}
                          </td>
                          <td>{c.sector || '—'}</td>
                          <td className="td-monto">{fmtMoney(c.revenue)}</td>
                          <td className="td-monto">{fmtMoney(c.volume)}</td>
                          <td>{(c.transactions || 0).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Company Health Panel */}
            <div style={card}>
              <h2 style={cardTitle}>
                <span className="material-symbols-outlined" style={{ color: '#f97316' }}>health_and_safety</span>
                Salud de Empresas
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center', padding: '1rem 0' }}>
                {/* Active */}
                <div style={{ textAlign: 'center', width: '100%' }}>
                  <div style={{
                    width: 80, height: 80, borderRadius: '50%', border: '4px solid #16a34a',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px'
                  }}>
                    <span className="material-symbols-outlined" style={{ color: '#16a34a', fontSize: 32 }}>check_circle</span>
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16a34a' }}>{companyHealth.active}</div>
                  <div style={{ fontSize: '0.78rem', color: '#9a3412', fontWeight: 600 }}>Empresas Activas</div>
                  <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 700 }}>{activePct}%</div>
                </div>

                {/* Divider */}
                <div style={{ width: '60%', height: 1, background: '#ffedd5' }} />

                {/* Suspended */}
                <div style={{ textAlign: 'center', width: '100%' }}>
                  <div style={{
                    width: 80, height: 80, borderRadius: '50%', border: '4px solid #dc2626',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px'
                  }}>
                    <span className="material-symbols-outlined" style={{ color: '#dc2626', fontSize: 32 }}>cancel</span>
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#dc2626' }}>{companyHealth.suspended}</div>
                  <div style={{ fontSize: '0.78rem', color: '#9a3412', fontWeight: 600 }}>Empresas Suspendidas</div>
                  <div style={{ fontSize: '0.72rem', color: '#dc2626', fontWeight: 700 }}>{suspendedPct}%</div>
                </div>

                {/* Health bar */}
                <div style={{ width: '100%' }}>
                  <div style={{ display: 'flex', borderRadius: 8, overflow: 'hidden', height: 12 }}>
                    <div style={{ width: `${activePct}%`, background: '#16a34a' }} />
                    <div style={{ width: `${suspendedPct}%`, background: '#dc2626' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* MRR Trend */}
            <div style={card}>
              <h2 style={cardTitle}>
                <span className="material-symbols-outlined" style={{ color: '#f97316' }}>show_chart</span>
                Tendencia MRR
              </h2>
              {mrrTrend.length === 0 ? (
                <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', color: '#c2410c', fontSize: '0.88rem' }}>
                  <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem', display: 'block', marginBottom: 6 }}>show_chart</span>
                  No hay datos de tendencia disponibles.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {mrrTrend.map((t, i) => {
                    const isPositive = t.change >= 0
                    return (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                        background: i === 0 ? '#fff7ed' : 'transparent', borderRadius: 8,
                        border: i === 0 ? '1px solid #ffedd5' : '1px solid transparent'
                      }}>
                        <span className="material-symbols-outlined" style={{
                          color: isPositive ? '#16a34a' : '#dc2626', fontSize: 18
                        }}>
                          {isPositive ? 'trending_up' : 'trending_down'}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '0.82rem', color: '#431407', fontWeight: 600 }}>{t.month}</div>
                          <div style={{ fontSize: '0.72rem', color: '#9a3412' }}>{fmtMoney(t.mrr)}</div>
                        </div>
                        <span style={{
                          fontSize: '0.82rem', fontWeight: 800,
                          color: isPositive ? '#16a34a' : '#dc2626'
                        }}>
                          {isPositive ? '+' : ''}{Number(t.change).toFixed(1)}%
                        </span>
                      </div>
                    )
                  })}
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

function KpiCard({ icon, label, value, accent = '#f97316' }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #ffedd5', borderRadius: 16,
      padding: '1.25rem', boxShadow: '0 1px 3px rgba(249,115,22,0.06)',
      display: 'flex', flexDirection: 'column', gap: 10
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 12, background: `${accent}14`,
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <span className="material-symbols-outlined" style={{ color: accent, fontSize: 22 }}>{icon}</span>
      </div>
      <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#431407' }}>{value}</div>
      <div style={{ fontSize: '0.78rem', color: '#9a3412', fontWeight: 600 }}>{label}</div>
    </div>
  )
}

export default AdminMetricasNegocio
