import { useState, useEffect } from 'react'
import api from '../../services/api'

function OperadorHistorial() {
  const [transactions, setTransactions] = useState([])
  const [todayCount, setTodayCount] = useState(0)
  const [dateFilter, setDateFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')

  const empName = (t) => t.Employee?.name || t.employee?.name || t.empleado || t.employeeName || '—'
  const compName = (t) => t.Company?.businessName || t.Company?.commercialName || t.company?.name || t.empresa || t.companyName || '—'
  const operatorName = (t) => t.Operator?.name || t.operator?.name || t.paidBy || t.pagadoPor || '—'

  const matchesDate = (t) => {
    if (dateFilter === 'all') return true
    const raw = t.date || t.fecha
    if (!raw) return true
    const d = new Date(raw)
    if (isNaN(d)) return true
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (dateFilter === 'today') {
      const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate())
      return dd.getTime() === today.getTime()
    }
    if (dateFilter === 'week') {
      const weekAgo = new Date(today)
      weekAgo.setDate(today.getDate() - 7)
      return d >= weekAgo
    }
    if (dateFilter === 'month') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    }
    return true
  }

  const matchesSearch = (t) => {
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return empName(t).toLowerCase().includes(q) || compName(t).toLowerCase().includes(q)
  }

  const filtered = transactions.filter((t) => matchesDate(t) && matchesSearch(t))

  const handleDownload = () => {
    const headers = ['Fecha', 'Hora', 'Empleado', 'Empresa', 'Monto', 'Comision', 'Metodo', 'Estado', 'Pagado por']
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const rows = filtered.map((t) => [
      t.date || t.fecha || '',
      t.time || t.hora || '',
      empName(t),
      compName(t),
      Number(t.amountRequested ?? t.amount ?? t.monto ?? 0).toFixed(2),
      Number(t.commission ?? t.comision ?? 0).toFixed(2),
      t.method || t.metodo || '',
      t.status || t.estado || '',
      operatorName(t),
    ].map(esc).join(','))
    const csv = [headers.map(esc).join(','), ...rows].join('\n')
    const blob = new Blob(['' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `reporte-operaciones-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, txRes] = await Promise.all([
          api.get('/transactions/statistics'),
          api.get('/transactions')
        ])
        const s = statsRes.data?.data || statsRes.data || {}
        setTodayCount(s.processedToday ?? 0)
        const data = Array.isArray(txRes.data) ? txRes.data : (txRes.data?.data || txRes.data?.transactions || [])
        setTransactions(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudo cargar el historial')
      }
    }
    fetchData()
  }, [])

  return (
    <div>
      <div className="dash-page-header">
        <h1>Historial de Operaciones</h1>
        <p className="dash-page-sub">Registro completo de pagos procesados</p>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{error}</div>}

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <button className="btn btn-primary" onClick={handleDownload}>Descargar reporte</button>
          <button className={`btn ${dateFilter === 'today' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setDateFilter(dateFilter === 'today' ? 'all' : 'today')}>Hoy</button>
          <button className={`btn ${dateFilter === 'week' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setDateFilter(dateFilter === 'week' ? 'all' : 'week')}>Esta semana</button>
          <button className={`btn ${dateFilter === 'month' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setDateFilter(dateFilter === 'month' ? 'all' : 'month')}>Este mes</button>
        </div>
        <div className="dash-search">
          <input type="text" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Operaciones recientes</h2>
          <span className="dash-count">{todayCount} hoy</span>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr><th>Fecha</th><th>Hora</th><th>Empleado</th><th>Empresa</th><th>Monto</th><th>Comisión</th><th>Método</th><th>Estado</th><th>Pagado por</th></tr>
            </thead>
            <tbody>
              {filtered.map((t, i) => (
                <tr key={t.id || i}>
                  <td>{t.date || t.fecha || '—'}</td>
                  <td>{t.time || t.hora || '—'}</td>
                  <td><span className="emp-name">{empName(t)}</span></td>
                  <td>{compName(t)}</td>
                  <td>${Number(t.amountRequested ?? t.amount ?? t.monto ?? 0).toFixed(2)}</td>
                  <td>${Number(t.commission || t.comision || 0).toFixed(2)}</td>
                  <td>{t.method || t.metodo || '—'}</td>
                  <td><span className={`status-badge ${(t.status === 'paid' || t.status === 'Pagado' || t.estado === 'Pagado') ? 'success' : (t.status === 'rejected' || t.status === 'Rechazado' || t.estado === 'Rechazado') ? 'error' : 'warning'}`}>{t.status || t.estado || '—'}</span></td>
                  <td>{operatorName(t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default OperadorHistorial
