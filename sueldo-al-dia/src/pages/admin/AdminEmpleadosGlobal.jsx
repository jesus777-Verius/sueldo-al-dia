import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (v) =>
  new Intl.NumberFormat('es-VE', { style: 'currency', currency: 'USD' }).format(v || 0)

const STATUS_COLORS = {
  active: 'green',
  inactive: 'red',
  approved: 'green',
  pending: 'amber',
  rejected: 'red',
}

export default function AdminEmpleadosGlobal() {
  const [employees, setEmployees] = useState([])
  const [stats, setStats] = useState(null)
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const [filters, setFilters] = useState({
    companyId: '',
    kycStatus: '',
    active: '',
    search: '',
  })

  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const fetchEmployees = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {}
      if (filters.companyId) params.companyId = filters.companyId
      if (filters.kycStatus) params.kycStatus = filters.kycStatus
      if (filters.active) params.active = filters.active
      if (filters.search) params.search = filters.search
      const res = await api.get('/admin/employees', { params })
      setEmployees(res.data?.employees || res.data || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar empleados')
      setToast({ type: 'error', message: 'Error al cargar empleados' })
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/employees/stats')
      setStats(res.data)
    } catch {
      // stats are non-critical
    }
  }

  const fetchCompanies = async () => {
    try {
      const res = await api.get('/admin/companies')
      setCompanies(res.data?.companies || res.data || [])
    } catch {
      // non-critical
    }
  }

  useEffect(() => {
    fetchCompanies()
    fetchStats()
  }, [])

  useEffect(() => {
    fetchEmployees()
  }, [filters.companyId, filters.kycStatus, filters.active])

  const handleSearch = (e) => {
    e.preventDefault()
    fetchEmployees()
  }

  const openDetail = async (employee) => {
    setSelectedEmployee(employee)
    setDetailLoading(true)
    try {
      const res = await api.get(`/admin/employees/${employee.id || employee._id}`)
      setSelectedEmployee(res.data?.employee || res.data || employee)
    } catch {
      setToast({ type: 'error', message: 'Error al cargar detalle del empleado' })
    } finally {
      setDetailLoading(false)
    }
  }

  const activePct = stats
    ? stats.total > 0
      ? ((stats.active / stats.total) * 100).toFixed(1)
      : '0'
    : '—'

  const adoptionRate =
    stats && stats.totalEmployees > 0
      ? ((stats.totalWithWithdrawals / stats.totalEmployees) * 100).toFixed(1)
      : stats?.adoptionRate
        ? (stats.adoptionRate * 100).toFixed(1)
        : '—'

  const topEmployees = stats?.topEmployees || stats?.topEmployeesByWithdrawals || []

  return (
    <div className="dash-page">
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Header */}
      <div className="dash-page-header">
        <h1>
          <span className="material-symbols-outlined">groups</span>
          Gestión de Empleados Global
        </h1>
      </div>

      {/* Stats Cards */}
      <div className="dash-stats-grid">
        {stats && (
          <>
            <div className="dash-card dash-stat-card">
              <span className="material-symbols-outlined">badge</span>
              <div>
                <span className="dash-stat-value">{stats.total ?? '—'}</span>
                <span className="dash-stat-label">Total empleados</span>
              </div>
            </div>
            <div className="dash-card dash-stat-card">
              <span className="material-symbols-outlined">check_circle</span>
              <div>
                <span className="dash-stat-value">{stats.active ?? '—'}</span>
                <span className="dash-stat-label">Activos</span>
              </div>
            </div>
            <div className="dash-card dash-stat-card">
              <span className="material-symbols-outlined">cancel</span>
              <div>
                <span className="dash-stat-value">{stats.inactive ?? '—'}</span>
                <span className="dash-stat-label">Inactivos</span>
              </div>
            </div>
            <div className="dash-card dash-stat-card">
              <span className="material-symbols-outlined">verified</span>
              <div>
                <span className="dash-stat-value">
                  {stats.kycApproved ?? stats.approved ?? '—'}
                </span>
                <span className="dash-stat-label">KYC Aprobado</span>
              </div>
            </div>
            <div className="dash-card dash-stat-card">
              <span className="material-symbols-outlined">hourglass_top</span>
              <div>
                <span className="dash-stat-value">
                  {stats.kycPending ?? stats.pending ?? '—'}
                </span>
                <span className="dash-stat-label">KYC Pendiente</span>
              </div>
            </div>
            <div className="dash-card dash-stat-card">
              <span className="material-symbols-outlined">block</span>
              <div>
                <span className="dash-stat-value">
                  {stats.kycRejected ?? stats.rejected ?? '—'}
                </span>
                <span className="dash-stat-label">KYC Rechazado</span>
              </div>
            </div>
            <div className="dash-card dash-stat-card">
              <span className="material-symbols-outlined">percent</span>
              <div>
                <span className="dash-stat-value">{activePct}%</span>
                <span className="dash-stat-label">% Activos</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Filters */}
      <div className="dash-card" style={{ marginBottom: '1.5rem' }}>
        <div className="dash-filters">
          <div className="dash-filter-group">
            <label>Empresa</label>
            <select
              value={filters.companyId}
              onChange={(e) =>
                setFilters((f) => ({ ...f, companyId: e.target.value }))
              }
            >
              <option value="">Todas las empresas</option>
              {companies.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name || c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="dash-filter-group">
            <label>KYC Status</label>
            <select
              value={filters.kycStatus}
              onChange={(e) =>
                setFilters((f) => ({ ...f, kycStatus: e.target.value }))
              }
            >
              <option value="">Todos</option>
              <option value="pending">Pendiente</option>
              <option value="approved">Aprobado</option>
              <option value="rejected">Rechazado</option>
            </select>
          </div>

          <div className="dash-filter-group">
            <label>Activo</label>
            <select
              value={filters.active}
              onChange={(e) =>
                setFilters((f) => ({ ...f, active: e.target.value }))
              }
            >
              <option value="">Todos</option>
              <option value="true">Sí</option>
              <option value="false">No</option>
            </select>
          </div>

          <form className="dash-filter-group dash-filter-search" onSubmit={handleSearch}>
            <label>Buscar</label>
            <input
              type="text"
              placeholder="Nombre, CI o email..."
              value={filters.search}
              onChange={(e) =>
                setFilters((f) => ({ ...f, search: e.target.value }))
              }
            />
            <button type="submit" className="btn btn-primary">
              <span className="material-symbols-outlined">search</span>
            </button>
          </form>
        </div>
      </div>

      {/* Employee Statistics Panel */}
      {stats && (
        <div className="dash-stats-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="dash-card dash-stat-card">
            <span className="material-symbols-outlined">trending_up</span>
            <div>
              <span className="dash-stat-value">{adoptionRate}%</span>
              <span className="dash-stat-label">Tasa de Adopción</span>
            </div>
          </div>
        </div>
      )}

      {topEmployees.length > 0 && (
        <div className="dash-card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ margin: '0 0 1rem' }}>
            <span className="material-symbols-outlined">leaderboard</span>
            Top Empleados por Retiros
          </h3>
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nombre</th>
                  <th>Retiros</th>
                  <th>Total Retirado</th>
                </tr>
              </thead>
              <tbody>
                {topEmployees.map((emp, idx) => (
                  <tr key={emp.id || emp._id || idx}>
                    <td>{idx + 1}</td>
                    <td>{emp.name || emp.nombre || '—'}</td>
                    <td>{emp.transactionCount ?? emp.transactions ?? '—'}</td>
                    <td>{fmtMoney(emp.totalWithdrawn ?? emp.totalRetirado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="dash-card">
        <div className="dash-table-wrapper">
          {loading ? (
            <div className="dash-loading">
              <span className="material-symbols-outlined spin">autorenew</span>
              Cargando empleados...
            </div>
          ) : error ? (
            <div className="dash-error">
              <span className="material-symbols-outlined">error</span>
              <p>{error}</p>
              <button className="btn btn-primary" onClick={fetchEmployees}>
                Reintentar
              </button>
            </div>
          ) : employees.length === 0 ? (
            <div className="dash-empty">
              <span className="material-symbols-outlined">search_off</span>
              <p>No se encontraron empleados</p>
            </div>
          ) : (
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>CI</th>
                  <th>Empresa</th>
                  <th>Email</th>
                  <th>Salario</th>
                  <th>Activo</th>
                  <th>KYC</th>
                  <th>Transacciones</th>
                  <th>Total Retirado</th>
                  <th>Último Acceso</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => {
                  const isActive = emp.active ?? emp.isActive
                  const kyc = emp.kycStatus || emp.kyc || 'pending'
                  return (
                    <tr
                      key={emp.id || emp._id}
                      onClick={() => openDetail(emp)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>
                        {emp.firstName || emp.name || emp.nombre || '—'}{' '}
                        {emp.lastName || emp.apellido || ''}
                      </td>
                      <td>{emp.ci || emp.identification || '—'}</td>
                      <td>
                        {emp.companyName ||
                          emp.company?.name ||
                          emp.company?.nombre ||
                          '—'}
                      </td>
                      <td>{emp.email || '—'}</td>
                      <td>{fmtMoney(emp.salary || emp.salario)}</td>
                      <td>
                        <span
                          className="status-badge"
                          style={{
                            backgroundColor:
                              STATUS_COLORS[isActive ? 'active' : 'inactive'] === 'green'
                                ? '#16a34a20'
                                : '#dc262620',
                            color:
                              STATUS_COLORS[isActive ? 'active' : 'inactive'] === 'green'
                                ? '#16a34a'
                                : '#dc2626',
                          }}
                        >
                          {isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <span
                          className="status-badge"
                          style={{
                            backgroundColor:
                              STATUS_COLORS[kyc] === 'green'
                                ? '#16a34a20'
                                : STATUS_COLORS[kyc] === 'amber'
                                  ? '#d9770620'
                                  : '#dc262620',
                            color:
                              STATUS_COLORS[kyc] === 'green'
                                ? '#16a34a'
                                : STATUS_COLORS[kyc] === 'amber'
                                  ? '#d97706'
                                  : '#dc2626',
                          }}
                        >
                          {kyc === 'approved'
                            ? 'Aprobado'
                            : kyc === 'rejected'
                              ? 'Rechazado'
                              : 'Pendiente'}
                        </span>
                      </td>
                      <td>{emp.transactionCount ?? emp.transactions ?? 0}</td>
                      <td>{fmtMoney(emp.totalWithdrawn ?? emp.totalRetirado)}</td>
                      <td>
                        {emp.lastAccess
                          ? new Date(emp.lastAccess).toLocaleDateString('es-VE')
                          : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedEmployee && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedEmployee(null)
          }}
        >
          <div className="modal-content dash-card">
            <div className="modal-header">
              <h2>
                <span className="material-symbols-outlined">person</span>
                Detalle del Empleado
              </h2>
              <button
                className="btn btn-outline"
                onClick={() => setSelectedEmployee(null)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {detailLoading ? (
              <div className="dash-loading">
                <span className="material-symbols-outlined spin">autorenew</span>
                Cargando detalle...
              </div>
            ) : (
              <div className="modal-body">
                {/* Employee Info */}
                <div className="modal-section">
                  <h3>Información Personal</h3>
                  <div className="modal-info-grid">
                    <div className="modal-info-item">
                      <span className="modal-info-label">Nombre</span>
                      <span className="modal-info-value">
                        {selectedEmployee.firstName || selectedEmployee.name || ''}{' '}
                        {selectedEmployee.lastName || selectedEmployee.apellido || ''}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">CI</span>
                      <span className="modal-info-value">
                        {selectedEmployee.ci || selectedEmployee.identification || '—'}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Email</span>
                      <span className="modal-info-value">
                        {selectedEmployee.email || '—'}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Empresa</span>
                      <span className="modal-info-value">
                        {selectedEmployee.companyName ||
                          selectedEmployee.company?.name ||
                          selectedEmployee.company?.nombre ||
                          '—'}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Salario</span>
                      <span className="modal-info-value">
                        {fmtMoney(selectedEmployee.salary || selectedEmployee.salario)}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Teléfono</span>
                      <span className="modal-info-value">
                        {selectedEmployee.phone || selectedEmployee.telefono || '—'}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Estado</span>
                      <span className="modal-info-value">
                        <span
                          className="status-badge"
                          style={{
                            backgroundColor:
                              selectedEmployee.active || selectedEmployee.isActive
                                ? '#16a34a20'
                                : '#dc262620',
                            color:
                              selectedEmployee.active || selectedEmployee.isActive
                                ? '#16a34a'
                                : '#dc2626',
                          }}
                        >
                          {selectedEmployee.active || selectedEmployee.isActive
                            ? 'Activo'
                            : 'Inactivo'}
                        </span>
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">KYC Status</span>
                      <span className="modal-info-value">
                        <span
                          className="status-badge"
                          style={{
                            backgroundColor:
                              STATUS_COLORS[
                                selectedEmployee.kycStatus || selectedEmployee.kyc || 'pending'
                              ] === 'green'
                                ? '#16a34a20'
                                : STATUS_COLORS[
                                      selectedEmployee.kycStatus || selectedEmployee.kyc || 'pending'
                                    ] === 'amber'
                                  ? '#d9770620'
                                  : '#dc262620',
                            color:
                              STATUS_COLORS[
                                selectedEmployee.kycStatus || selectedEmployee.kyc || 'pending'
                              ] === 'green'
                                ? '#16a34a'
                                : STATUS_COLORS[
                                      selectedEmployee.kycStatus || selectedEmployee.kyc || 'pending'
                                    ] === 'amber'
                                  ? '#d97706'
                                  : '#dc2626',
                          }}
                        >
                          {(selectedEmployee.kycStatus || selectedEmployee.kyc || 'pending') ===
                          'approved'
                            ? 'Aprobado'
                            : (selectedEmployee.kycStatus || selectedEmployee.kyc || 'pending') ===
                                'rejected'
                              ? 'Rechazado'
                              : 'Pendiente'}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Summary Stats */}
                <div className="modal-section">
                  <h3>Resumen</h3>
                  <div className="modal-info-grid">
                    <div className="modal-info-item">
                      <span className="modal-info-label">Transacciones</span>
                      <span className="modal-info-value">
                        {selectedEmployee.transactionCount ??
                          selectedEmployee.transactions ??
                          0}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Total Retirado</span>
                      <span className="modal-info-value">
                        {fmtMoney(
                          selectedEmployee.totalWithdrawn ?? selectedEmployee.totalRetirado
                        )}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Último Acceso</span>
                      <span className="modal-info-value">
                        {selectedEmployee.lastAccess
                          ? new Date(selectedEmployee.lastAccess).toLocaleString('es-VE')
                          : '—'}
                      </span>
                    </div>
                    <div className="modal-info-item">
                      <span className="modal-info-label">Fecha de Registro</span>
                      <span className="modal-info-value">
                        {selectedEmployee.createdAt
                          ? new Date(selectedEmployee.createdAt).toLocaleDateString('es-VE')
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Withdrawal History */}
                <div className="modal-section">
                  <h3>
                    <span className="material-symbols-outlined">history</span>
                    Historial de Retiros
                  </h3>
                  {(
                    selectedEmployee.withdrawals ||
                    selectedEmployee.transactionsList ||
                    selectedEmployee.history ||
                    []
                  ).length > 0 ? (
                    <div className="dash-table-wrapper">
                      <table className="dash-table">
                        <thead>
                          <tr>
                            <th>Fecha</th>
                            <th>Monto</th>
                            <th>Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(
                            selectedEmployee.withdrawals ||
                            selectedEmployee.transactionsList ||
                            selectedEmployee.history ||
                            []
                          ).map((w, idx) => (
                            <tr key={w.id || w._id || idx}>
                              <td>
                                {w.date || w.createdAt
                                  ? new Date(w.date || w.createdAt).toLocaleDateString(
                                      'es-VE'
                                    )
                                  : '—'}
                              </td>
                              <td>{fmtMoney(w.amount || w.monto)}</td>
                              <td>
                                <span
                                  className="status-badge"
                                  style={{
                                    backgroundColor:
                                      w.status === 'approved' || w.status === 'completed'
                                        ? '#16a34a20'
                                        : w.status === 'rejected'
                                          ? '#dc262620'
                                          : '#d9770620',
                                    color:
                                      w.status === 'approved' || w.status === 'completed'
                                        ? '#16a34a'
                                        : w.status === 'rejected'
                                          ? '#dc2626'
                                          : '#d97706',
                                  }}
                                >
                                  {w.status === 'approved'
                                    ? 'Aprobado'
                                    : w.status === 'completed'
                                      ? 'Completado'
                                      : w.status === 'rejected'
                                        ? 'Rechazado'
                                        : 'Pendiente'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="dash-empty" style={{ padding: '1.5rem' }}>
                      <span className="material-symbols-outlined">receipt_long</span>
                      <p>No hay retiros registrados</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        .dash-stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
        .dash-stat-card {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 1rem 1.25rem;
        }
        .dash-stat-card .material-symbols-outlined {
          font-size: 2rem;
          color: var(--primary, #6366f1);
        }
        .dash-stat-value {
          display: block;
          font-size: 1.5rem;
          font-weight: 700;
          line-height: 1.2;
        }
        .dash-stat-label {
          display: block;
          font-size: 0.8rem;
          color: var(--text-muted, #6b7280);
        }
        .dash-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 1rem;
          align-items: flex-end;
        }
        .dash-filter-group {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          flex: 1;
          min-width: 150px;
        }
        .dash-filter-group label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-muted, #6b7280);
        }
        .dash-filter-group select,
        .dash-filter-group input {
          padding: 0.5rem 0.75rem;
          border: 1px solid var(--border, #e5e7eb);
          border-radius: 0.5rem;
          background: var(--bg, #fff);
          font-size: 0.9rem;
        }
        .dash-filter-search {
          flex-direction: row;
          align-items: flex-end;
          gap: 0.5rem;
        }
        .dash-filter-search input {
          flex: 1;
        }
        .dash-filter-search .btn {
          padding: 0.5rem 0.75rem;
        }
        .status-badge {
          display: inline-block;
          padding: 0.2rem 0.6rem;
          border-radius: 999px;
          font-size: 0.78rem;
          font-weight: 600;
          white-space: nowrap;
        }
        .dash-table-wrapper {
          overflow-x: auto;
        }
        .dash-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.88rem;
        }
        .dash-table th {
          text-align: left;
          padding: 0.65rem 0.75rem;
          border-bottom: 2px solid var(--border, #e5e7eb);
          font-weight: 600;
          white-space: nowrap;
          color: var(--text-muted, #6b7280);
        }
        .dash-table td {
          padding: 0.65rem 0.75rem;
          border-bottom: 1px solid var(--border, #e5e7eb);
        }
        .dash-table tbody tr:hover {
          background: var(--hover-bg, #f9fafb);
        }
        .dash-loading,
        .dash-empty,
        .dash-error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 3rem 1rem;
          color: var(--text-muted, #6b7280);
          gap: 0.75rem;
        }
        .dash-loading .material-symbols-outlined,
        .dash-empty .material-symbols-outlined,
        .dash-error .material-symbols-outlined {
          font-size: 2.5rem;
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1rem;
        }
        .modal-content {
          width: 100%;
          max-width: 720px;
          max-height: 90vh;
          overflow-y: auto;
          padding: 1.5rem;
        }
        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.5rem;
        }
        .modal-header h2 {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin: 0;
          font-size: 1.25rem;
        }
        .modal-body {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        .modal-section h3 {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          margin: 0 0 0.75rem;
          font-size: 1rem;
          color: var(--text-muted, #6b7280);
          border-bottom: 1px solid var(--border, #e5e7eb);
          padding-bottom: 0.4rem;
        }
        .modal-info-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 0.75rem;
        }
        .modal-info-item {
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .modal-info-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-muted, #6b7280);
          text-transform: uppercase;
        }
        .modal-info-value {
          font-size: 0.95rem;
        }
      `}</style>
    </div>
  )
}
