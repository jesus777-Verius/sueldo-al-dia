import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function AdminDeducciones() {
  const [deductions, setDeductions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/admin/deductions')
      setDeductions(Array.isArray(res.data?.deductions) ? res.data.deductions : Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      setError('Error al cargar las deducciones')
      setToast({ type: 'error', message: 'No se pudieron cargar los reportes de deducciones' })
    } finally {
      setLoading(false)
    }
  }

  const filtered = deductions.filter(d => {
    if (!search) return true
    const term = search.toLowerCase()
    return (d.empresa || d.companyName || '').toLowerCase().includes(term) ||
           (d.period || d.periodo || '').toLowerCase().includes(term)
  })

  const totalDeductions = deductions.reduce((sum, d) => sum + (d.totalDeductions || d.total_deducciones || d.total || 0), 0)
  const avgDeduction = deductions.length > 0 ? totalDeductions / deductions.length : 0
  const companyCount = new Set(deductions.map(d => d.empresa || d.companyName || '')).size
  const maxDeduction = deductions.length > 0 ? Math.max(...deductions.map(d => d.totalDeductions || d.total_deducciones || d.total || 0)) : 0

  const exportCSV = () => {
    if (filtered.length === 0) {
      setToast({ type: 'warning', message: 'No hay datos para exportar' })
      return
    }
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const headers = ['Empresa', 'Período', 'Total Deducciones', 'Fecha']
    const csv = [
      headers.join(','),
      ...filtered.map(d => [
        escape(d.empresa || d.companyName || ''),
        escape(d.period || d.periodo || ''),
        escape(d.totalDeductions || d.total_deducciones || d.total || 0),
        escape(d.date || d.fecha || '')
      ].join(','))
    ].join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'deducciones.csv'
    a.click()
    URL.revokeObjectURL(url)
    setToast({ type: 'success', message: 'CSV exportado correctamente' })
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px', gap: 12 }}>
        <span className="material-symbols-outlined" style={{ animation: 'spin 1s linear infinite', color: '#f97316' }}>
          progress_activity
        </span>
        <span style={{ color: '#94a3b8', fontSize: 14 }}>Cargando deducciones...</span>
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
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: 10, color: '#f97316' }}>
              receipt_long
            </span>
            Reporte de Deducciones
          </h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 14 }}>
            Consulta los reportes de deducciones de todas las empresas
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline" onClick={exportCSV}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>download</span>
            Exportar CSV
          </button>
          <button className="btn btn-outline" onClick={loadData}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>refresh</span>
            Actualizar
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 20 }}>
        <StatTile icon="payments" label="Total Deducciones" value={fmtMoney(totalDeductions)} color="#f97316" />
        <StatTile icon="calculate" label="Promedio por Empresa" value={fmtMoney(avgDeduction)} color="#3b82f6" />
        <StatTile icon="business" label="Empresas" value={companyCount} color="#6366f1" />
        <StatTile icon="trending_up" label="Mayor Deducción" value={fmtMoney(maxDeduction)} color="#ef4444" />
      </div>

      <div className="dash-toolbar">
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 400 }}>
          <span className="material-symbols-outlined" style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            fontSize: 20, color: '#64748b'
          }}>search</span>
          <input
            type="text"
            placeholder="Buscar por empresa o período..."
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
      </div>

      <div className="dash-card dash-table-wrapper" style={{ borderRadius: 12, overflow: 'hidden' }}>
        <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Empresa', 'Período', 'Total Deducciones', 'Fecha'].map(h => (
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
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 44, display: 'block', marginBottom: 8, opacity: 0.4 }}>receipt_long</span>
                  No hay reportes de deducciones disponibles.
                </td>
              </tr>
            ) : (
              filtered.map((d, i) => {
                const dateStr = d.date || d.fecha
                  ? new Date(d.date || d.fecha).toLocaleString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })
                  : '—'
                const total = d.totalDeductions || d.total_deducciones || d.total || 0
                return (
                  <tr
                    key={d.id || i}
                    style={{ borderBottom: '1px solid rgba(100,116,139,0.08)', transition: 'background 0.15s' }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(100,116,139,0.06)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
                  >
                    <td style={{ padding: '14px 16px', fontSize: 14, fontWeight: 500 }}>
                      {d.empresa || d.companyName || 'Sin nombre'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        padding: '4px 12px',
                        borderRadius: 12,
                        fontSize: 12,
                        fontWeight: 600,
                        background: 'rgba(99,102,241,0.12)',
                        color: '#818cf8'
                      }}>
                        {d.period || d.periodo || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 14, fontWeight: 700, color: '#f97316' }}>
                      {fmtMoney(total)}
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

      {filtered.length > 0 && (
        <div style={{ padding: '12px 16px', fontSize: 13, color: '#64748b' }}>
          Mostrando {filtered.length} de {deductions.length} registros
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
        <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#e2e8f0' }}>{value}</div>
        <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>{label}</div>
      </div>
    </div>
  )
}
