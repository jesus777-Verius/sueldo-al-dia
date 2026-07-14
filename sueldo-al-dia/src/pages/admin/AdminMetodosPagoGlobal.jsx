import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const TYPES = ['Todos', 'PagoMovil', 'Transferencia', 'Zelle']

function typeBadge(type) {
  const map = {
    PagoMovil: { bg: '#e8f5e9', color: '#2e7d32', label: 'Pago Móvil' },
    Transferencia: { bg: '#e3f2fd', color: '#1565c0', label: 'Transferencia' },
    Zelle: { bg: '#fce4ec', color: '#c62828', label: 'Zelle' },
  }
  const s = map[type] || { bg: '#eee', color: '#333', label: type }
  return (
    <span
      className="status-badge"
      style={{ background: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  )
}

function statusBadge(verified) {
  return (
    <span
      className="status-badge"
      style={{
        background: verified ? '#e8f5e9' : '#fff3e0',
        color: verified ? '#2e7d32' : '#e65100',
      }}
    >
      {verified ? 'Verificado' : 'Pendiente'}
    </span>
  )
}

export default function AdminMetodosPagoGlobal() {
  const [methods, setMethods] = useState([])
  const [stats, setStats] = useState(null)
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const [filterCompany, setFilterCompany] = useState('')
  const [filterType, setFilterType] = useState('Todos')
  const [search, setSearch] = useState('')

  const fetchAll = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (filterCompany) params.companyId = filterCompany
      if (filterType !== 'Todos') params.type = filterType

      const [methodsRes, statsRes, companiesRes] = await Promise.all([
        api.get('/admin/payment-methods', { params }),
        api.get('/admin/payment-methods/stats'),
        api.get('/admin/companies'),
      ])

      setMethods(methodsRes.data)
      setStats(statsRes.data)
      setCompanies(companiesRes.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar los datos')
      setToast({ type: 'error', message: 'Error al cargar los datos' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
  }, [filterCompany, filterType])

  const filtered = methods.filter((m) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (m.companyName || '').toLowerCase().includes(q) ||
      (m.bank || '').toLowerCase().includes(q) ||
      (m.phone || '').includes(q) ||
      (m.account || '').toLowerCase().includes(q) ||
      (m.holder || '').toLowerCase().includes(q)
    )
  })

  const companiesWithoutMethods = companies.filter((c) => {
    return !methods.some((m) => m.companyId === c.id || m.companyId === c._id)
  })

  const formatDate = (d) => {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('es-VE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="dash-page-header">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
          <div className="spinner" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dash-page-header">
        <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#e53935' }}>error</span>
          <p style={{ marginTop: '1rem', color: '#e53935' }}>{error}</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={fetchAll}>
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <h1>Gestión de Métodos de Pago Global</h1>
        <p style={{ color: '#666', marginTop: '0.25rem' }}>
          Administra todos los métodos de pago de todas las empresas
        </p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="dash-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#1976d2' }}>account_balance_wallet</span>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Total métodos</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.total ?? methods.length}</div>
              </div>
            </div>
          </div>

          <div className="dash-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#2e7d32' }}>verified</span>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Verificados</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#2e7d32' }}>{stats.verified ?? 0}</div>
              </div>
            </div>
          </div>

          <div className="dash-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#e65100' }}>pending</span>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Pendientes</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e65100' }}>{stats.pending ?? 0}</div>
              </div>
            </div>
          </div>

          <div className="dash-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#2e7d32' }}>smartphone</span>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Pago Móvil</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.pagoMovil ?? 0}</div>
              </div>
            </div>
          </div>

          <div className="dash-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#1565c0' }}>account_balance</span>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Transferencia</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.transferencia ?? 0}</div>
              </div>
            </div>
          </div>

          <div className="dash-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#c62828' }}>bolt</span>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#666' }}>Zelle</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stats.zelle ?? 0}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="dash-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', color: '#666' }}>Empresa</label>
            <select
              className="btn btn-outline"
              value={filterCompany}
              onChange={(e) => setFilterCompany(e.target.value)}
              style={{ minWidth: 180 }}
            >
              <option value="">Todas las empresas</option>
              {companies.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name || c.companyName}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', color: '#666' }}>Tipo</label>
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              {TYPES.map((t) => (
                <button
                  key={t}
                  className={`btn ${filterType === t ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setFilterType(t)}
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
                >
                  {t === 'Todos' ? 'Todos' : t === 'PagoMovil' ? 'Pago Móvil' : t}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, minWidth: 200 }}>
            <label style={{ fontSize: '0.75rem', color: '#666' }}>Buscar</label>
            <div style={{ position: 'relative' }}>
              <span
                className="material-symbols-outlined"
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 20, color: '#999' }}
              >
                search
              </span>
              <input
                type="text"
                placeholder="Empresa, banco, teléfono, cuenta..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.75rem 0.5rem 2.25rem',
                  border: '1px solid #ddd',
                  borderRadius: 6,
                  fontSize: '0.9rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="dash-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>
            Métodos de Pago ({filtered.length})
          </h2>
          <button className="btn btn-outline" onClick={fetchAll} style={{ fontSize: '0.8rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>refresh</span>
            Actualizar
          </button>
        </div>

        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Tipo</th>
                <th>Banco</th>
                <th>Teléfono</th>
                <th>Cuenta</th>
                <th>Titular</th>
                <th>Estado</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '3rem 1rem', color: '#999' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: '0.5rem' }}>
                      search_off
                    </span>
                    No se encontraron métodos de pago
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id || m._id}>
                    <td style={{ fontWeight: 500 }}>{m.companyName || '—'}</td>
                    <td>{typeBadge(m.type)}</td>
                    <td>{m.bank || '—'}</td>
                    <td style={{ fontFamily: 'monospace' }}>{m.phone || '—'}</td>
                    <td style={{ fontFamily: 'monospace' }}>{m.account || '—'}</td>
                    <td>{m.holder || '—'}</td>
                    <td>{statusBadge(m.verified)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(m.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Usage Breakdown */}
      {stats && stats.usageBreakdown && stats.usageBreakdown.length > 0 && (
        <div className="dash-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 1rem' }}>
            Métodos más utilizados
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {stats.usageBreakdown.map((item, idx) => {
              const maxCount = Math.max(...stats.usageBreakdown.map((i) => i.count))
              const pct = maxCount > 0 ? (item.count / maxCount) * 100 : 0
              return (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ minWidth: 140, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {typeBadge(item.type)}
                    {item.bank && (
                      <span style={{ color: '#666', fontSize: '0.75rem' }}>- {item.bank}</span>
                    )}
                  </div>
                  <div style={{ flex: 1, background: '#f0f0f0', borderRadius: 6, height: 24, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: item.type === 'PagoMovil'
                          ? '#4caf50'
                          : item.type === 'Transferencia'
                          ? '#2196f3'
                          : '#e91e63',
                        borderRadius: 6,
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                  <div style={{ minWidth: 60, textAlign: 'right', fontWeight: 600, fontSize: '0.9rem' }}>
                    {item.count}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Companies without payment methods */}
      {companiesWithoutMethods.length > 0 && (
        <div
          className="dash-card"
          style={{
            padding: '1.25rem',
            borderLeft: '4px solid #ff9800',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#ff9800', marginTop: 2 }}>
              warning
            </span>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.5rem', color: '#e65100' }}>
                Empresas sin métodos de pago ({companiesWithoutMethods.length})
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#666', margin: '0 0 0.75rem' }}>
                Las siguientes empresas no tienen ningún método de pago registrado:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {companiesWithoutMethods.map((c) => (
                  <span
                    key={c.id || c._id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.35rem 0.75rem',
                      background: '#fff3e0',
                      borderRadius: 20,
                      fontSize: '0.8rem',
                      color: '#e65100',
                      fontWeight: 500,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>business</span>
                    {c.name || c.companyName}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
