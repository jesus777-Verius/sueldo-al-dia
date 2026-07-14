import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (v) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(v || 0)

const STATUS_CONFIG = {
  ok: { label: 'OK', bg: '#10b981', color: '#fff' },
  bajo: { label: 'Bajo', bg: '#f59e0b', color: '#000' },
  insuficiente: { label: 'Insuficiente', bg: '#ef4444', color: '#fff' }
}

const MOVEMENT_TYPES = {
  deposit: { label: 'Depósito', color: '#10b981' },
  retention: { label: 'Retención', color: '#ef4444' },
  release: { label: 'Liberación', color: '#3b82f6' },
  adjustment: { label: 'Ajuste', color: '#f59e0b' }
}

export default function AdminFondosGarantia() {
  const [funds, setFunds] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [toast, setToast] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const [fundsRes, statsRes] = await Promise.all([
        api.get('/admin/funds'),
        api.get('/admin/funds/stats')
      ])
      setFunds(fundsRes.data?.funds || fundsRes.data || [])
      setStats(statsRes.data || null)
    } catch (err) {
      setError('Error al cargar fondos de garantía')
      setToast({ type: 'error', message: 'No se pudieron cargar los datos' })
    } finally {
      setLoading(false)
    }
  }

  function computeStatus(fund) {
    if (fund.disponible < 0 || fund.saldo < fund.minimo * 0.3) return 'insuficiente'
    if (fund.saldo < fund.minimo) return 'bajo'
    return 'ok'
  }

  function computeDisponible(fund) {
    return (fund.saldo || 0) - (fund.comprometido || 0)
  }

  const enrichedFunds = funds.map((f) => ({
    ...f,
    _status: computeStatus(f),
    _disponible: computeDisponible(f)
  }))

  const filteredFunds = enrichedFunds.filter((f) => {
    if (statusFilter === 'low' && f._status === 'ok') return false
    if (statusFilter === 'insufficient' && f._status !== 'insuficiente') return false
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      const empresa = (f.empresa || f.companyName || '').toLowerCase()
      if (!empresa.includes(term)) return false
    }
    return true
  })

  const lowFunds = enrichedFunds.filter((f) => f._status !== 'ok')
  const recentMovements = stats?.recentMovements || stats?.movements || []

  function handleRetry() {
    loadData()
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', gap: 12 }}>
        <span className="material-symbols-outlined" style={{ animation: 'spin 1s linear infinite', color: '#6366f1' }}>
          progress_activity
        </span>
        <span style={{ color: '#94a3b8', fontSize: 14 }}>Cargando fondos de garantía...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#ef4444' }}>error</span>
        <p style={{ color: '#ef4444', marginTop: 12 }}>{error}</p>
        <button className="btn btn-primary" onClick={handleRetry} style={{ marginTop: 16 }}>
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: '0 0 40px' }}>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="dash-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#e2e8f0' }}>
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: 10, color: '#6366f1' }}>
              account_balance
            </span>
            Fondos de Garantía Global
          </h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 14 }}>
            Supervisión y gestión de todos los fondos del sistema
          </p>
        </div>
        <button className="btn btn-outline" onClick={handleRetry}>
          <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>refresh</span>
          Actualizar
        </button>
      </div>

      {/* Low funds alert */}
      {lowFunds.length > 0 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '14px 20px',
          marginBottom: 24,
          borderRadius: 10,
          background: 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(245,158,11,0.1))',
          border: '1px solid rgba(239,68,68,0.3)',
          color: '#fca5a5'
        }}>
          <span className="material-symbols-outlined" style={{ color: '#ef4444', fontSize: 24 }}>warning</span>
          <div>
            <strong style={{ color: '#ef4444' }}>Atención:</strong> {lowFunds.length} {lowFunds.length === 1 ? 'fondo tiene' : 'fondos tienen'} saldo bajo o insuficiente.
          </div>
        </div>
      )}

      {/* Stats cards */}
      {stats && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 16,
          marginBottom: 28
        }}>
          {[
            {
              label: 'Total Fondos',
              value: stats.totalFunds ?? stats.total ?? enrichedFunds.length,
              icon: 'account_balance',
              color: '#6366f1'
            },
            {
              label: 'Saldo Total',
              value: fmtMoney(stats.totalBalance ?? stats.totalSaldo),
              icon: 'savings',
              color: '#10b981'
            },
            {
              label: 'Comprometido',
              value: fmtMoney(stats.totalCommitted ?? stats.totalComprometido),
              icon: 'lock',
              color: '#f59e0b'
            },
            {
              label: 'Disponible',
              value: fmtMoney(stats.totalAvailable ?? stats.totalDisponible),
              icon: 'check_circle',
              color: '#3b82f6'
            },
            {
              label: 'Fondos Bajos',
              value: stats.lowFunds ?? lowFunds.length,
              icon: 'warning',
              color: '#ef4444'
            }
          ].map((card, i) => (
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

      {/* Filters */}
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
            { key: 'all', label: 'Todos' },
            { key: 'low', label: 'Bajos' },
            { key: 'insufficient', label: 'Insuficientes' }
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

      {/* Funds table */}
      <div className="dash-card" style={{
        borderRadius: 12,
        background: 'rgba(30,41,59,0.6)',
        border: '1px solid rgba(100,116,139,0.15)',
        overflow: 'hidden',
        marginBottom: 32
      }}>
        <div className="dash-table-wrapper" style={{ overflowX: 'auto' }}>
          <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                {['Empresa', 'Saldo', 'Comprometido', 'Disponible', 'Mínimo', 'Estado'].map((h) => (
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
              {filteredFunds.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8, opacity: 0.4 }}>search_off</span>
                    No se encontraron fondos con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredFunds.map((fund) => {
                  const isInsufficient = fund._status === 'insuficiente'
                  return (
                    <tr key={fund.id || fund.empresa} style={{
                      borderBottom: '1px solid rgba(100,116,139,0.08)',
                      background: isInsufficient ? 'rgba(239,68,68,0.08)' : 'transparent',
                      transition: 'background 0.15s'
                    }}
                    onMouseEnter={(e) => { if (!isInsufficient) e.currentTarget.style.background = 'rgba(100,116,139,0.06)' }}
                    onMouseLeave={(e) => { if (!isInsufficient) e.currentTarget.style.background = 'transparent' }}
                    >
                      <td style={{ padding: '14px 16px', fontSize: 14, color: '#e2e8f0', fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {isInsufficient && (
                            <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#ef4444' }}>error</span>
                          )}
                          {fund.empresa || fund.companyName || 'Sin nombre'}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 14, color: isInsufficient ? '#ef4444' : '#e2e8f0', fontWeight: 500 }}>
                        {fmtMoney(fund.saldo)}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 14, color: '#f59e0b' }}>
                        {fmtMoney(fund.comprometido)}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 14, color: fund._disponible < 0 ? '#ef4444' : '#10b981', fontWeight: 600 }}>
                        {fmtMoney(fund._disponible)}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 14, color: '#94a3b8' }}>
                        {fmtMoney(fund.minimo)}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '4px 12px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 600,
                          background: `${STATUS_CONFIG[fund._status].bg}20`,
                          color: STATUS_CONFIG[fund._status].bg,
                          border: `1px solid ${STATUS_CONFIG[fund._status].bg}40`
                        }}>
                          {STATUS_CONFIG[fund._status].label}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        {filteredFunds.length > 0 && (
          <div style={{
            padding: '12px 16px',
            borderTop: '1px solid rgba(100,116,139,0.1)',
            fontSize: 13,
            color: '#64748b'
          }}>
            Mostrando {filteredFunds.length} de {enrichedFunds.length} fondos
          </div>
        )}
      </div>

      {/* Recent movements */}
      {recentMovements.length > 0 && (
        <div>
          <h2 style={{
            fontSize: 18,
            fontWeight: 600,
            color: '#e2e8f0',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 22, color: '#6366f1' }}>history</span>
            Movimientos Recientes
          </h2>
          <div className="dash-card" style={{
            borderRadius: 12,
            background: 'rgba(30,41,59,0.6)',
            border: '1px solid rgba(100,116,139,0.15)',
            overflow: 'hidden'
          }}>
            <div className="dash-table-wrapper" style={{ overflowX: 'auto' }}>
              <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    {['Fecha', 'Empresa', 'Tipo', 'Concepto', 'Monto'].map((h) => (
                      <th key={h} style={{
                        textAlign: 'left',
                        padding: '12px 16px',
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
                  {recentMovements.slice(0, 15).map((mov, i) => {
                    const movType = MOVEMENT_TYPES[mov.tipo] || { label: mov.tipo, color: '#94a3b8' }
                    return (
                      <tr key={mov.id || i} style={{
                        borderBottom: '1px solid rgba(100,116,139,0.08)',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(100,116,139,0.06)' }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                      >
                        <td style={{ padding: '12px 16px', fontSize: 13, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                          {mov.fecha ? new Date(mov.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: 13, color: '#e2e8f0' }}>
                          {mov.empresa || mov.companyName || '-'}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: 16,
                            fontSize: 12,
                            fontWeight: 600,
                            background: `${movType.color}18`,
                            color: movType.color
                          }}>
                            {movType.label}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', fontSize: 13, color: '#cbd5e1' }}>
                          {mov.concepto || mov.description || '-'}
                        </td>
                        <td style={{
                          padding: '12px 16px',
                          fontSize: 13,
                          fontWeight: 600,
                          color: (mov.tipo === 'deposit' || mov.tipo === 'release') ? '#10b981' : '#ef4444',
                          whiteSpace: 'nowrap'
                        }}>
                          {(mov.tipo === 'deposit' || mov.tipo === 'release') ? '+' : '-'}{fmtMoney(mov.monto || mov.amount || 0)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
