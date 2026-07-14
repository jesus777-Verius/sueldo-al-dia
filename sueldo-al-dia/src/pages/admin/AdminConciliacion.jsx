import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (n) => new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' }).format(n)

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'approved', label: 'Aprobadas' },
  { value: 'paid', label: 'Pagadas' },
  { value: 'rejected', label: 'Rechazadas' },
  { value: 'completed', label: 'Completadas' },
]

const statusBadgeClass = (s) => {
  switch (s) {
    case 'pending': return 'status-badge status-pending'
    case 'approved': return 'status-badge status-approved'
    case 'paid': return 'status-badge status-paid'
    case 'rejected': return 'status-badge status-rejected'
    case 'completed': return 'status-badge status-completed'
    default: return 'status-badge'
  }
}

const statusLabel = (s) => {
  switch (s) {
    case 'pending': return 'Pendiente'
    case 'approved': return 'Aprobada'
    case 'paid': return 'Pagada'
    case 'rejected': return 'Rechazada'
    case 'completed': return 'Completada'
    default: return s
  }
}

function AdminConciliacion() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [companyFilter, setCompanyFilter] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [processing, setProcessing] = useState(null)
  const [toast, setToast] = useState(null)

  const fetchTransactions = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (companyFilter) params.company = companyFilter
      if (search) params.search = search
      const res = await api.get('/admin/reconciliation', { params })
      setTransactions(res.data.transactions || res.data || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar transacciones')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTransactions()
  }, [statusFilter, companyFilter])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTransactions()
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const companies = [...new Set(transactions.map((t) => t.company_name).filter(Boolean))]

  const filtered = transactions.filter((t) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (t.employee_name || '').toLowerCase().includes(q) ||
      (t.employee_ci || '').toLowerCase().includes(q) ||
      (t.company_name || '').toLowerCase().includes(q) ||
      String(t.id).includes(q)
    )
  })

  const stats = {
    total: transactions.length,
    pending: transactions.filter((t) => t.status === 'pending').length,
    approved: transactions.filter((t) => t.status === 'approved').length,
    paid: transactions.filter((t) => t.status === 'paid').length,
    rejected: transactions.filter((t) => t.status === 'rejected').length,
    totalPending: transactions
      .filter((t) => t.status === 'pending')
      .reduce((sum, t) => sum + (t.amount || t.amount_requested || 0), 0),
  }

  const handleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSelectAll = () => {
    const pendingRows = filtered.filter((t) => t.status === 'pending')
    if (selected.size === pendingRows.length && pendingRows.length > 0) {
      setSelected(new Set())
    } else {
      setSelected(new Set(pendingRows.map((t) => t.id)))
    }
  }

  const updateStatus = async (id, status) => {
    setProcessing(id)
    try {
      await api.patch(`/admin/reconciliation/${id}`, { status })
      setTransactions((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status } : t))
      )
      setSelected((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
      setToast({ type: 'success', message: `Transacción actualizada a ${statusLabel(status)}` })
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Error al actualizar' })
    } finally {
      setProcessing(null)
    }
  }

  const bulkAction = async (status) => {
    if (selected.size === 0) return
    const ids = [...selected]
    setProcessing('bulk')
    try {
      await Promise.all(ids.map((id) => api.patch(`/admin/reconciliation/${id}`, { status })))
      setTransactions((prev) =>
        prev.map((t) => (ids.includes(t.id) ? { ...t, status } : t))
      )
      setSelected(new Set())
      setToast({ type: 'success', message: `${ids.length} transacciones actualizadas a ${statusLabel(status)}` })
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Error en acción masiva' })
    } finally {
      setProcessing(null)
    }
  }

  const exportCSV = () => {
    const reconciled = transactions.filter(
      (t) => t.status === 'approved' || t.status === 'paid' || t.status === 'completed'
    )
    if (reconciled.length === 0) {
      setToast({ type: 'warning', message: 'No hay transacciones reconciliadas para exportar' })
      return
    }
    const headers = [
      'Fecha',
      'Empresa',
      'Empleado',
      'CI',
      'Monto Solicitado',
      'Enviado',
      'Comisión',
      'Método',
      'Estado',
      'Operador',
    ]
    const rows = reconciled.map((t) => [
      t.date || t.created_at || '',
      t.company_name || '',
      t.employee_name || '',
      t.employee_ci || '',
      t.amount_requested || t.amount || 0,
      t.amount_sent || t.amount || 0,
      t.commission || 0,
      t.payment_method || '',
      t.status,
      t.operator || '',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `conciliacion_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    setToast({ type: 'success', message: `CSV exportado: ${reconciled.length} transacciones` })
  }

  return (
    <div className="admin-conciliacion">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1>
            <span className="material-symbols-outlined">account_balance</span>
            Conciliación y Pagos
          </h1>
          <p>Gestiona y reconcilia las transacciones de adelantos de sueldo</p>
        </div>
        <button className="btn btn-primary" onClick={exportCSV}>
          <span className="material-symbols-outlined">download</span>
          Exportar a contabilidad
        </button>
      </div>

      <div className="stats-grid stats-grid-6">
        <div className="dash-card stat-card">
          <span className="material-symbols-outlined stat-icon">receipt_long</span>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total transacciones</div>
        </div>
        <div className="dash-card stat-card stat-pending">
          <span className="material-symbols-outlined stat-icon">pending</span>
          <div className="stat-value">{stats.pending}</div>
          <div className="stat-label">Pendientes</div>
        </div>
        <div className="dash-card stat-card stat-approved">
          <span className="material-symbols-outlined stat-icon">check_circle</span>
          <div className="stat-value">{stats.approved}</div>
          <div className="stat-label">Aprobadas</div>
        </div>
        <div className="dash-card stat-card stat-paid">
          <span className="material-symbols-outlined stat-icon">payments</span>
          <div className="stat-value">{stats.paid}</div>
          <div className="stat-label">Pagadas</div>
        </div>
        <div className="dash-card stat-card stat-rejected">
          <span className="material-symbols-outlined stat-icon">cancel</span>
          <div className="stat-value">{stats.rejected}</div>
          <div className="stat-label">Rechazadas</div>
        </div>
        <div className="dash-card stat-card stat-amount">
          <span className="material-symbols-outlined stat-icon">savings</span>
          <div className="stat-value">{fmtMoney(stats.totalPending)}</div>
          <div className="stat-label">Monto total pendiente</div>
        </div>
      </div>

      <div className="dash-card filters-bar">
        <div className="filter-group">
          <label>Estado</label>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Empresa</label>
          <select
            className="form-select"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
          >
            <option value="">Todas</option>
            {companies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group filter-search">
          <label>Buscar</label>
          <div className="search-input-wrapper">
            <span className="material-symbols-outlined">search</span>
            <input
              type="text"
              className="form-input"
              placeholder="Nombre, CI, empresa, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                className="search-clear"
                onClick={() => setSearch('')}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="dash-card bulk-actions-bar">
          <span className="bulk-count">{selected.size} seleccionadas</span>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => bulkAction('approved')}
            disabled={processing === 'bulk'}
          >
            <span className="material-symbols-outlined">check</span>
            Aprobar seleccionadas
          </button>
          <button
            className="btn btn-outline btn-sm btn-danger"
            onClick={() => bulkAction('rejected')}
            disabled={processing === 'bulk'}
          >
            <span className="material-symbols-outlined">close</span>
            Rechazar seleccionadas
          </button>
        </div>
      )}

      <div className="dash-card">
        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Cargando transacciones...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <span className="material-symbols-outlined">error</span>
            <p>{error}</p>
            <button className="btn btn-primary btn-sm" onClick={fetchTransactions}>
              Reintentar
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <span className="material-symbols-outlined">search_off</span>
            <p>No se encontraron transacciones</p>
          </div>
        ) : (
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th className="col-check">
                    <input
                      type="checkbox"
                      checked={
                        filtered.filter((t) => t.status === 'pending').length > 0 &&
                        selected.size === filtered.filter((t) => t.status === 'pending').length
                      }
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th>Fecha</th>
                  <th>Empresa</th>
                  <th>Empleado</th>
                  <th>CI</th>
                  <th>Monto Solicitado</th>
                  <th>Enviado</th>
                  <th>Comisión</th>
                  <th>Método</th>
                  <th>Estado</th>
                  <th>Operador</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr
                    key={t.id}
                    className={`row-${t.status}${selected.has(t.id) ? ' row-selected' : ''}`}
                  >
                    <td className="col-check">
                      {t.status === 'pending' && (
                        <input
                          type="checkbox"
                          checked={selected.has(t.id)}
                          onChange={() => handleSelect(t.id)}
                        />
                      )}
                    </td>
                    <td>{t.date || t.created_at || '-'}</td>
                    <td>{t.company_name || '-'}</td>
                    <td>{t.employee_name || '-'}</td>
                    <td>{t.employee_ci || '-'}</td>
                    <td className="col-money">{fmtMoney(t.amount_requested || t.amount || 0)}</td>
                    <td className="col-money">{fmtMoney(t.amount_sent || t.amount || 0)}</td>
                    <td className="col-money">{fmtMoney(t.commission || 0)}</td>
                    <td>{t.payment_method || '-'}</td>
                    <td>
                      <span className={statusBadgeClass(t.status)}>
                        {statusLabel(t.status)}
                      </span>
                    </td>
                    <td>{t.operator || '-'}</td>
                    <td className="col-actions">
                      {t.status === 'pending' && (
                        <>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => updateStatus(t.id, 'approved')}
                            disabled={processing === t.id}
                          >
                            <span className="material-symbols-outlined">check</span>
                            Aprobar
                          </button>
                          <button
                            className="btn btn-outline btn-sm btn-danger"
                            onClick={() => updateStatus(t.id, 'rejected')}
                            disabled={processing === t.id}
                          >
                            <span className="material-symbols-outlined">close</span>
                            Rechazar
                          </button>
                        </>
                      )}
                      {t.status === 'approved' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => updateStatus(t.id, 'paid')}
                          disabled={processing === t.id}
                        >
                          <span className="material-symbols-outlined">payments</span>
                          Marcar Pagado
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminConciliacion
