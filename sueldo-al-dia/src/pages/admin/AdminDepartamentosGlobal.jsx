import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (n) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(n || 0)

export default function AdminDepartamentosGlobal() {
  const [departamentos, setDepartamentos] = useState([])
  const [stats, setStats] = useState(null)
  const [companies, setCompanies] = useState([])
  const [companyId, setCompanyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    loadData()
  }, [companyId])

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (companyId) params.companyId = companyId
      const [deptRes, statsRes, companiesRes] = await Promise.all([
        api.get('/admin/departments', { params }),
        api.get('/admin/departments/stats'),
        api.get('/admin/companies'),
      ])
      setDepartamentos(deptRes.data?.departments || deptRes.data || [])
      setStats(statsRes.data?.stats || statsRes.data || null)
      setCompanies(companiesRes.data?.companies || companiesRes.data || [])
    } catch (err) {
      console.error('Error loading departments data:', err)
      setError('Error al cargar los datos de departamentos')
      setToast({ type: 'error', message: 'Error al cargar los datos' })
    } finally {
      setLoading(false)
    }
  }

  const totalDept = stats?.totalDepartments ?? departamentos.length
  const totalEmp = stats?.totalEmployees ?? departamentos.reduce((s, d) => s + (d.activeEmployees ?? d.active ?? 0), 0)
  const totalEmpAll = departamentos.reduce((s, d) => s + (d.totalEmployees ?? d.total ?? d.activeEmployees ?? d.active ?? 0), 0)
  const avgEmp = totalDept > 0 ? (totalEmp / totalDept).toFixed(1) : '0'
  const totalPresupuesto = departamentos.reduce((s, d) => s + (d.budget ?? d.presupuesto ?? 0), 0)
  const totalSalario = departamentos.reduce((s, d) => s + (d.totalSalary ?? d.salarioTotal ?? 0), 0)

  const companyBreakdown = departamentos.reduce((acc, d) => {
    const name = d.companyName ?? d.company?.name ?? 'Sin empresa'
    if (!acc[name]) acc[name] = { count: 0, employees: 0 }
    acc[name].count++
    acc[name].employees += d.activeEmployees ?? d.active ?? d.totalEmployees ?? d.total ?? 0
    return acc
  }, {})
  const maxDeptCompany = Math.max(1, ...Object.values(companyBreakdown).map((v) => v.count))

  const companyList = Object.entries(companyBreakdown)
    .sort((a, b) => b[1].count - a[1].count)

  function getUtilizationClass(util) {
    if (util >= 90) return 'util-high'
    if (util >= 70) return 'util-medium'
    return 'util-low'
  }

  if (loading) {
    return (
      <div className="admin-page">
        <div className="loading-state">
          <span className="material-symbols-outlined spinning">progress_activity</span>
          <p>Cargando departamentos globales...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="admin-page">
        <div className="error-state">
          <span className="material-symbols-outlined">error</span>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadData}>
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div className="header-left">
          <span className="material-symbols-outlined header-icon">apartment</span>
          <div>
            <h1>Gestión de Departamentos Global</h1>
            <p className="header-subtitle">Vista consolidada de todos los departamentos de todas las empresas</p>
          </div>
        </div>
        <button className="btn btn-outline" onClick={loadData}>
          <span className="material-symbols-outlined">refresh</span>
          Actualizar
        </button>
      </div>

      <div className="dash-stats-grid">
        <div className="dash-card stat-card">
          <div className="stat-icon blue">
            <span className="material-symbols-outlined">category</span>
          </div>
          <div className="stat-info">
            <span className="stat-value">{totalDept}</span>
            <span className="stat-label">Total Departamentos</span>
          </div>
        </div>
        <div className="dash-card stat-card">
          <div className="stat-icon green">
            <span className="material-symbols-outlined">groups</span>
          </div>
          <div className="stat-info">
            <span className="stat-value">{totalEmp}</span>
            <span className="stat-label">Total Empleados Activos</span>
          </div>
        </div>
        <div className="dash-card stat-card">
          <div className="stat-icon purple">
            <span className="material-symbols-outlined">calculate</span>
          </div>
          <div className="stat-info">
            <span className="stat-value">{avgEmp}</span>
            <span className="stat-label">Promedio Empleados/Depto</span>
          </div>
        </div>
        <div className="dash-card stat-card">
          <div className="stat-icon orange">
            <span className="material-symbols-outlined">account_balance_wallet</span>
          </div>
          <div className="stat-info">
            <span className="stat-value">{fmtMoney(totalPresupuesto)}</span>
            <span className="stat-label">Presupuesto Total</span>
          </div>
        </div>
        <div className="dash-card stat-card">
          <div className="stat-icon red">
            <span className="material-symbols-outlined">payments</span>
          </div>
          <div className="stat-info">
            <span className="stat-value">{fmtMoney(totalSalario)}</span>
            <span className="stat-label">Salario Total</span>
          </div>
        </div>
      </div>

      <div className="dash-card filter-bar">
        <div className="filter-group">
          <label htmlFor="company-filter">
            <span className="material-symbols-outlined">filter_list</span>
            Filtrar por empresa
          </label>
          <select
            id="company-filter"
            className="form-select"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
          >
            <option value="">Todas las empresas</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-summary">
          <span className="badge">{departamentos.length} departamento{departamentos.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      <div className="dash-card">
        <div className="card-header">
          <h2>
            <span className="material-symbols-outlined">table_chart</span>
            Departamentos
          </h2>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Departamento</th>
                <th>Empresa</th>
                <th>Gerente</th>
                <th>Empleados</th>
                <th>Presupuesto</th>
                <th>Límite %</th>
                <th>Salario Total</th>
              </tr>
            </thead>
            <tbody>
              {departamentos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-row">
                    <span className="material-symbols-outlined">inventory_2</span>
                    No hay departamentos para mostrar
                  </td>
                </tr>
              ) : (
                departamentos.map((d) => {
                  const active = d.activeEmployees ?? d.active ?? 0
                  const total = d.totalEmployees ?? d.total ?? active
                  const limit = d.utilizationLimit ?? d.limitePorcentaje ?? 100
                  const empUtil = total > 0 ? Math.round((active / total) * 100) : 0
                  const limitPct = limit
                  const budget = d.budget ?? d.presupuesto ?? 0
                  const salary = d.totalSalary ?? d.salarioTotal ?? 0
                  return (
                    <tr key={d.id}>
                      <td className="cell-bold">
                        <span className="material-symbols-outlined cell-icon">domain</span>
                        {d.name ?? d.nombre}
                      </td>
                      <td>
                        <span className="badge badge-outline">{d.companyName ?? d.company?.name ?? '-'}</span>
                      </td>
                      <td>{d.managerName ?? d.manager?.name ?? d.gerente ?? 'Sin asignar'}</td>
                      <td>
                        <span className="emp-count">
                          <strong>{active}</strong> / {total}
                        </span>
                      </td>
                      <td className="cell-money">{fmtMoney(budget)}</td>
                      <td>
                        <span className={`status-badge ${getUtilizationClass(limitPct)}`}>
                          {limitPct}%
                        </span>
                      </td>
                      <td className="cell-money">{fmtMoney(salary)}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dash-grid-2">
        <div className="dash-card">
          <div className="card-header">
            <h2>
              <span className="material-symbols-outlined">business</span>
              Desglose por Empresa
            </h2>
          </div>
          <div className="company-breakdown">
            {companyList.length === 0 ? (
              <div className="empty-state-small">
                <p>No hay datos de empresas disponibles</p>
              </div>
            ) : (
              companyList.map(([name, data]) => (
                <div className="breakdown-row" key={name}>
                  <div className="breakdown-label">
                    <span className="breakdown-name">{name}</span>
                    <span className="breakdown-count">
                      {data.count} depto{data.count !== 1 ? 's' : ''} &middot; {data.employees} emp
                    </span>
                  </div>
                  <div className="breakdown-bar-track">
                    <div
                      className="breakdown-bar-fill"
                      style={{ width: `${(data.count / maxDeptCompany) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="dash-card">
          <div className="card-header">
            <h2>
              <span className="material-symbols-outlined">speed</span>
              Utilización de Departamentos
            </h2>
          </div>
          <div className="utilization-overview">
            {departamentos.length === 0 ? (
              <div className="empty-state-small">
                <p>No hay datos de utilización disponibles</p>
              </div>
            ) : (
              <>
                {(() => {
                  const utilData = departamentos.map((d) => {
                    const active = d.activeEmployees ?? d.active ?? 0
                    const limit = d.utilizationLimit ?? d.limitePorcentaje ?? 100
                    return { name: d.name ?? d.nombre, active, limit }
                  }).sort((a, b) => b.limit - a.limit)
                  const high = utilData.filter((d) => d.limit >= 90).length
                  const medium = utilData.filter((d) => d.limit >= 70 && d.limit < 90).length
                  const low = utilData.filter((d) => d.limit < 70).length
                  return (
                    <div className="util-summary-row">
                      <div className="util-badge-group">
                        <span className="status-badge util-high">{high} Alto</span>
                        <span className="status-badge util-medium">{medium} Medio</span>
                        <span className="status-badge util-low">{low} Bajo</span>
                      </div>
                    </div>
                  )
                })()}
                <div className="util-list">
                  {departamentos
                    .map((d) => {
                      const active = d.activeEmployees ?? d.active ?? 0
                      const total = d.totalEmployees ?? d.total ?? active
                      const limit = d.utilizationLimit ?? d.limitePorcentaje ?? 100
                      const pct = total > 0 ? Math.round((active / total) * 100) : 0
                      return { name: d.name ?? d.nombre, active, total, limit, pct }
                    })
                    .sort((a, b) => b.limit - a.limit)
                    .map((item) => (
                      <div className="util-row" key={item.name}>
                        <div className="util-row-info">
                          <span className="util-row-name">{item.name}</span>
                          <span className="util-row-detail">
                            {item.active}/{item.total} empleados
                          </span>
                        </div>
                        <div className="util-row-bar-wrapper">
                          <div className="util-row-bar-track">
                            <div
                              className={`util-row-bar-fill ${getUtilizationClass(item.limit)}`}
                              style={{ width: `${Math.min(item.limit, 100)}%` }}
                            />
                          </div>
                          <span className={`status-badge ${getUtilizationClass(item.limit)}`}>
                            {item.limit}%
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .admin-page { padding: 1.5rem; max-width: 1400px; margin: 0 auto; }
        .loading-state, .error-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 2rem; gap: 1rem; text-align: center; color: var(--text-secondary, #666); }
        .loading-state .material-symbols-outlined, .error-state .material-symbols-outlined { font-size: 2.5rem; }
        .spinning { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .dash-page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem; }
        .header-left { display: flex; align-items: center; gap: 0.75rem; }
        .header-icon { font-size: 2rem; color: var(--primary, #4361ee); }
        .dash-page-header h1 { margin: 0; font-size: 1.5rem; color: var(--text-primary, #1a1a2e); }
        .header-subtitle { margin: 0.25rem 0 0; font-size: 0.85rem; color: var(--text-secondary, #666); }

        .dash-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
        .dash-card { background: var(--bg-card, #fff); border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); overflow: hidden; }
        .stat-card { display: flex; align-items: center; gap: 1rem; padding: 1.25rem; }
        .stat-icon { width: 48px; height: 48px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
        .stat-icon .material-symbols-outlined { font-size: 1.5rem; color: #fff; }
        .stat-icon.blue { background: linear-gradient(135deg, #4361ee, #3a56d4); }
        .stat-icon.green { background: linear-gradient(135deg, #2ec4b6, #20a89c); }
        .stat-icon.purple { background: linear-gradient(135deg, #7b2cbf, #6a24ad); }
        .stat-icon.orange { background: linear-gradient(135deg, #f77f00, #e07200); }
        .stat-icon.red { background: linear-gradient(135deg, #e63946, #d32f3e); }
        .stat-info { display: flex; flex-direction: column; }
        .stat-value { font-size: 1.35rem; font-weight: 700; color: var(--text-primary, #1a1a2e); }
        .stat-label { font-size: 0.78rem; color: var(--text-secondary, #666); }

        .filter-bar { display: flex; align-items: flex-end; justify-content: space-between; padding: 1rem 1.25rem; margin-bottom: 1.5rem; gap: 1rem; flex-wrap: wrap; }
        .filter-group { display: flex; flex-direction: column; gap: 0.4rem; }
        .filter-group label { display: flex; align-items: center; gap: 0.35rem; font-size: 0.82rem; font-weight: 600; color: var(--text-secondary, #666); }
        .filter-group label .material-symbols-outlined { font-size: 1rem; }
        .form-select { padding: 0.5rem 0.75rem; border: 1px solid var(--border, #e0e0e0); border-radius: 8px; font-size: 0.88rem; background: var(--bg-input, #fff); color: var(--text-primary, #1a1a2e); min-width: 240px; }
        .badge { padding: 0.3rem 0.65rem; border-radius: 20px; font-size: 0.78rem; font-weight: 600; background: var(--bg-badge, #eef); color: var(--primary, #4361ee); }
        .badge-outline { background: transparent; border: 1px solid var(--primary, #4361ee); color: var(--primary, #4361ee); }

        .card-header { padding: 1rem 1.25rem 0.75rem; border-bottom: 1px solid var(--border, #eee); }
        .card-header h2 { margin: 0; font-size: 1rem; display: flex; align-items: center; gap: 0.5rem; color: var(--text-primary, #1a1a2e); }
        .card-header h2 .material-symbols-outlined { font-size: 1.2rem; color: var(--primary, #4361ee); }

        .dash-table-wrapper { overflow-x: auto; }
        .dash-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
        .dash-table thead th { padding: 0.75rem 1rem; text-align: left; font-weight: 600; color: var(--text-secondary, #666); font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.3px; border-bottom: 2px solid var(--border, #eee); white-space: nowrap; }
        .dash-table tbody td { padding: 0.7rem 1rem; border-bottom: 1px solid var(--border, #f5f5f5); vertical-align: middle; }
        .dash-table tbody tr:hover { background: var(--bg-hover, #f8f9ff); }
        .cell-bold { font-weight: 600; display: flex; align-items: center; gap: 0.4rem; }
        .cell-icon { font-size: 1.1rem; color: var(--primary, #4361ee); }
        .cell-money { font-family: 'SF Mono', 'Fira Code', monospace; font-size: 0.85rem; }
        .emp-count { font-family: 'SF Mono', 'Fira Code', monospace; }
        .emp-count strong { color: var(--primary, #4361ee); }
        .empty-row { text-align: center; padding: 3rem 1rem !important; color: var(--text-secondary, #999); }
        .empty-row .material-symbols-outlined { display: block; font-size: 2rem; margin-bottom: 0.5rem; }

        .status-badge { padding: 0.2rem 0.6rem; border-radius: 12px; font-size: 0.75rem; font-weight: 600; }
        .util-high { background: #fde8ea; color: #e63946; }
        .util-medium { background: #fff3e0; color: #e67e22; }
        .util-low { background: #e8f5e9; color: #2e7d32; }

        .dash-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-top: 1.5rem; }

        .company-breakdown { padding: 1rem 1.25rem; display: flex; flex-direction: column; gap: 0.85rem; }
        .breakdown-row { display: flex; flex-direction: column; gap: 0.3rem; }
        .breakdown-label { display: flex; align-items: center; justify-content: space-between; }
        .breakdown-name { font-weight: 600; font-size: 0.88rem; color: var(--text-primary, #1a1a2e); }
        .breakdown-count { font-size: 0.78rem; color: var(--text-secondary, #666); }
        .breakdown-bar-track { width: 100%; height: 8px; background: var(--bg-bar, #f0f0f5); border-radius: 4px; overflow: hidden; }
        .breakdown-bar-fill { height: 100%; background: linear-gradient(90deg, var(--primary, #4361ee), #6c8cff); border-radius: 4px; transition: width 0.5s ease; min-width: 4px; }
        .empty-state-small { padding: 2rem; text-align: center; color: var(--text-secondary, #999); font-size: 0.88rem; }

        .utilization-overview { padding: 1rem 1.25rem; }
        .util-summary-row { margin-bottom: 1rem; }
        .util-badge-group { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .util-list { display: flex; flex-direction: column; gap: 0.75rem; }
        .util-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
        .util-row-info { display: flex; flex-direction: column; min-width: 120px; }
        .util-row-name { font-weight: 600; font-size: 0.85rem; color: var(--text-primary, #1a1a2e); }
        .util-row-detail { font-size: 0.75rem; color: var(--text-secondary, #666); }
        .util-row-bar-wrapper { display: flex; align-items: center; gap: 0.75rem; flex: 1; }
        .util-row-bar-track { flex: 1; height: 8px; background: var(--bg-bar, #f0f0f5); border-radius: 4px; overflow: hidden; }
        .util-row-bar-fill { height: 100%; border-radius: 4px; transition: width 0.5s ease; }
        .util-row-bar-fill.util-high { background: #e63946; }
        .util-row-bar-fill.util-medium { background: #e67e22; }
        .util-row-bar-fill.util-low { background: #2e7d32; }

        .btn { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.5rem 1rem; border-radius: 8px; font-size: 0.85rem; font-weight: 600; cursor: pointer; border: none; transition: all 0.2s; }
        .btn-primary { background: var(--primary, #4361ee); color: #fff; }
        .btn-primary:hover { background: var(--primary-hover, #3a56d4); }
        .btn-outline { background: transparent; border: 1px solid var(--border, #e0e0e0); color: var(--text-primary, #1a1a2e); }
        .btn-outline:hover { background: var(--bg-hover, #f5f5ff); border-color: var(--primary, #4361ee); color: var(--primary, #4361ee); }
        .btn .material-symbols-outlined { font-size: 1.1rem; }

        @media (max-width: 1024px) {
          .dash-grid-2 { grid-template-columns: 1fr; }
        }
        @media (max-width: 768px) {
          .dash-stats-grid { grid-template-columns: 1fr 1fr; }
          .dash-page-header { flex-direction: column; align-items: flex-start; gap: 0.75rem; }
          .filter-bar { flex-direction: column; align-items: stretch; }
          .form-select { min-width: 100%; }
        }
      `}</style>
    </div>
  )
}