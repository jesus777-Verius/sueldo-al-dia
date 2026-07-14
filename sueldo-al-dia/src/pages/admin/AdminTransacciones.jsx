import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem' }
const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const FILTERS = [
  { key: '', label: 'Todas' },
  { key: 'pending', label: 'Pendientes' },
  { key: 'approved', label: 'Aprobadas' },
  { key: 'paid', label: 'Pagadas' },
  { key: 'completed', label: 'Conciliadas' },
  { key: 'rejected', label: 'Rechazadas' },
]

const statusClass = (s) => s === 'Pagado' || s === 'Conciliado' ? 'success' : s === 'Rechazado' ? 'error' : 'warning'

function AdminTransacciones() {
  const [txs, setTxs] = useState([])
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [actionLoading, setActionLoading] = useState(null)

  const load = (statusKey = filter) => {
    setLoading(true)
    setError('')
    api.get('/admin/transactions', { params: statusKey ? { status: statusKey, limit: 200 } : { limit: 200 } })
      .then(res => setTxs(Array.isArray(res.data) ? res.data : []))
      .catch(err => setError(err.response?.data?.error || 'No se pudieron cargar las transacciones'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(filter) }, [filter])

  const filtered = txs.filter(t => {
    if (!search) return true
    const q = search.toLowerCase()
    return (t.employee || '').toLowerCase().includes(q) || (t.company || '').toLowerCase().includes(q) || (t.reference || '').toLowerCase().includes(q) || (t.ci || '').toLowerCase().includes(q)
  })

  const sum = filtered.reduce((acc, t) => {
    acc.total += t.amountSent
    acc.commission += t.commission
    if (t.statusKey === 'paid' || t.statusKey === 'completed') acc.paid += 1
    if (t.statusKey === 'pending') acc.pending += 1
    return acc
  }, { total: 0, commission: 0, paid: 0, pending: 0 })

  const handlePay = async (id) => {
    try {
      setActionLoading(id)
      await api.post(`/admin/transactions/${id}/pay`)
      setToast({ type: 'success', message: 'Transacción pagada exitosamente' })
      load(filter)
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.error || 'Error al pagar' })
    } finally { setActionLoading(null) }
  }

  const handleReject = async (id) => {
    const reason = prompt('Motivo del rechazo:')
    if (!reason) return
    try {
      setActionLoading(id)
      await api.post(`/admin/transactions/${id}/reject`, { reason })
      setToast({ type: 'success', message: 'Transacción rechazada' })
      load(filter)
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.error || 'Error al rechazar' })
    } finally { setActionLoading(null) }
  }

  const exportCSV = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const headers = ['Fecha', 'Referencia', 'Empresa', 'Empleado', 'Cédula', 'Solicitado', 'Comisión', 'Enviado', 'Método', 'Operador', 'Estado']
    const rows = filtered.map(t => [t.date, t.reference, t.company, t.employee, t.ci, t.amountRequested, t.commission, t.amountSent, t.method, t.operator, t.status])
    const csv = [headers.map(esc).join(',')].concat(rows.map(r => r.map(esc).join(','))).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'transacciones-globales.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Transacciones Globales</h1>
          <p className="dash-page-sub">Monitor y control de todos los adelantos de la plataforma</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-outline btn-sm" onClick={exportCSV}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>Exportar
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => load(filter)}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>Actualizar
          </button>
        </div>
      </div>

      {error && <div style={errorBanner}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 16 }}>
        <SummaryTile icon="functions" label="Transacciones" value={filtered.length} />
        <SummaryTile icon="payments" label="Volumen enviado" value={fmtMoney(sum.total)} />
        <SummaryTile icon="savings" label="Comisiones" value={fmtMoney(sum.commission)} />
        <SummaryTile icon="schedule" label="Pendientes" value={sum.pending} warn={sum.pending > 0} />
      </div>

      <div className="dash-toolbar" style={{ marginBottom: 16 }}>
        <div className="dash-toolbar-left" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {FILTERS.map(f => (
            <button key={f.key} className={`btn btn-sm ${filter === f.key ? 'btn-primary' : 'btn-outline'}`} onClick={() => setFilter(f.key)}>{f.label}</button>
          ))}
        </div>
        <div className="dash-search">
          <input type="text" placeholder="Buscar empresa, empleado, referencia..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr><th>Fecha</th><th>Referencia</th><th>Empresa</th><th>Empleado</th><th>Solicitado</th><th>Comisión</th><th>Enviado</th><th>Método</th><th>Operador</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} style={{ textAlign: 'center', padding: 30, color: '#9a3412' }}>Cargando transacciones...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={11} style={{ textAlign: 'center', padding: 40, color: '#c2410c' }}>No hay transacciones que coincidan.</td></tr>
              ) : filtered.map((t, i) => (
                <tr key={t.id || i}>
                  <td style={{ whiteSpace: 'nowrap' }}>{t.date}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{t.reference || '—'}</td>
                  <td>{t.company}</td>
                  <td><span className="emp-name">{t.employee}</span></td>
                  <td>{fmtMoney(t.amountRequested)}</td>
                  <td>{fmtMoney(t.commission)}</td>
                  <td className="td-monto">{fmtMoney(t.amountSent)}</td>
                  <td>{t.method}</td>
                  <td>{t.operator}</td>
                  <td><span className={`status-badge ${statusClass(t.status)}`}>{t.status}</span></td>
                  <td>
                    {(t.statusKey === 'pending' || t.statusKey === 'approved') && (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-sm btn-primary" disabled={actionLoading === t.id} onClick={() => handlePay(t.id)} style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>
                          {actionLoading === t.id ? '...' : 'Pagar'}
                        </button>
                        <button className="btn btn-sm btn-outline" disabled={actionLoading === t.id} onClick={() => handleReject(t.id)} style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', borderColor: '#ef4444', color: '#ef4444' }}>
                          Rechazar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}

function SummaryTile({ icon, label, value, warn }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 14, padding: '0.9rem 1.1rem', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="material-symbols-outlined" style={{ color: warn ? '#dc2626' : '#f97316' }}>{icon}</span>
      </div>
      <div>
        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#431407' }}>{value}</div>
        <div style={{ fontSize: '0.76rem', color: '#9a3412' }}>{label}</div>
      </div>
    </div>
  )
}

export default AdminTransacciones
