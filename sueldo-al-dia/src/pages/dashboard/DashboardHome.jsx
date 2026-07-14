import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { DonutChart } from '../../components/charts/Charts'

const STATUS_LABELS = { pending: 'Pendientes', pendiente: 'Pendientes', paid: 'Pagadas', pagado: 'Pagadas', completed: 'Conciliadas', rejected: 'Rechazadas', rechazado: 'Rechazadas' }
const STATUS_COLORS = { Pendientes: '#f59e0b', Pagadas: '#16a34a', Conciliadas: '#0284c7', Rechazadas: '#dc2626' }


const COLORS = ['#f97316', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899']

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => {
    const v = c == null ? '' : String(c)
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function DashboardHome() {
  const { user } = useAuth()
  const companyId = user?.companyId
  const navigate = useNavigate()

  const [onboarding, setOnboarding] = useState(true)

  const [employeeCount, setEmployeeCount] = useState(0)
  const [employeesLoading, setEmployeesLoading] = useState(true)
  const [employeesError, setEmployeesError] = useState(null)

  const [summary, setSummary] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [summaryError, setSummaryError] = useState(null)

  const [fund, setFund] = useState(null)
  const [fundLoading, setFundLoading] = useState(true)
  const [fundError, setFundError] = useState(null)

  const [transactions, setTransactions] = useState([])
  const [transactionsLoading, setTransactionsLoading] = useState(true)
  const [transactionsError, setTransactionsError] = useState(null)

  const [statistics, setStatistics] = useState(null)
  const [statisticsLoading, setStatisticsLoading] = useState(true)
  const [statisticsError, setStatisticsError] = useState(null)

  const fetchAll = () => {
    if (!companyId) return

    setEmployeesLoading(true)
    setEmployeesError(null)
    setSummaryLoading(true)
    setSummaryError(null)
    setFundLoading(true)
    setFundError(null)
    setTransactionsLoading(true)
    setTransactionsError(null)
    setStatisticsLoading(true)
    setStatisticsError(null)

    api.get(`/companies/${companyId}/employees`).then(res => {
      const data = res.data
      setEmployeeCount(typeof data === 'object' ? (data.count ?? (Array.isArray(data) ? data.length : 0)) : data)
    }).catch(err => setEmployeesError(err.message)).finally(() => setEmployeesLoading(false))

    api.get(`/companies/${companyId}/transactions/summary`).then(res => {
      setSummary(res.data)
    }).catch(err => setSummaryError(err.message)).finally(() => setSummaryLoading(false))

    api.get(`/companies/${companyId}/fund`).then(res => {
      setFund(res.data)
    }).catch(err => setFundError(err.message)).finally(() => setFundLoading(false))

    api.get(`/companies/${companyId}/transactions`, { params: { limit: 10 } }).then(res => {
      const data = Array.isArray(res.data) ? res.data : (res.data.data ?? res.data.transactions ?? [])
      setTransactions(data)
    }).catch(err => setTransactionsError(err.message)).finally(() => setTransactionsLoading(false))

    // Solo válido si el rol puede acceder a estadísticas globales; se ignora el error si no.
    api.get('/transactions/statistics').then(res => {
      setStatistics(res.data)
    }).catch(err => setStatisticsError(err.message)).finally(() => setStatisticsLoading(false))
  }

  useEffect(() => {
    fetchAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId])

  // Derivar conteos por status desde el summary de empresa (array {status,count,total})
  const summaryArray = Array.isArray(summary) ? summary : (Array.isArray(summary?.summary) ? summary.summary : [])
  const byStatus = summaryArray.reduce((acc, s) => {
    acc[(s.status || '').toLowerCase()] = s
    return acc
  }, {})
  const sumCount = (...keys) => keys.reduce((t, k) => t + (byStatus[k]?.count ?? 0), 0)
  const sumTotal = (...keys) => keys.reduce((t, k) => t + (byStatus[k]?.total ?? 0), 0)
  const totalRequests = summaryArray.reduce((t, s) => t + (s.count ?? 0), 0)

  // Donut real de solicitudes por estado (agrupa etiquetas equivalentes)
  const statusDonut = (() => {
    const grouped = {}
    summaryArray.forEach(s => {
      const label = STATUS_LABELS[(s.status || '').toLowerCase()] || (s.status || 'Otros')
      grouped[label] = (grouped[label] || 0) + (s.count ?? 0)
    })
    return Object.entries(grouped).map(([label, value]) => ({ label, value, color: STATUS_COLORS[label] || '#fb923c' }))
  })()

  const handleExport = () => {
    const rows = [['Empleado', 'Monto', 'Días trabajados', 'Estado', 'Hora']]
    recentRequests.forEach(r => rows.push([r.name, r.monto, r.dias, r.estado, r.hora]))
    downloadCSV('solicitudes-recientes.csv', rows)
  }

  const statusLabels = { paid: 'Pagado', pending: 'Pendiente', rejected: 'Rechazado' }
  const recentRequests = (transactions || []).map((t, i) => {
    const empName = t.employeeName || t.Employee?.name || t.employee?.name || 'Desconocido'
    const rawStatus = (t.status || 'pending').toLowerCase()
    return {
      name: empName,
      monto: Number(t.amount ?? t.amountRequested ?? t.amountSent ?? 0),
      dias: t.workedDays ?? t.daysWorked ?? t.Employee?.daysWorked ?? t.days ?? 0,
      estado: statusLabels[rawStatus] || (t.status || 'Pendiente'),
      hora: t.time || t.createdAt || '',
      initials: getInitials(empName),
      color: COLORS[i % COLORS.length],
    }
  })

  const fmt = (val) => `$${Number(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const empVal = employeesLoading ? '...' : employeesError ? '--' : employeeCount
  const empChange = summary?.employeeChange ?? 12
  const empTrend = employeesLoading ? '' : employeesError ? '' : `${empChange >= 0 ? '+' : ''}${empChange}% este mes`

  const reqVal = summaryLoading ? '...' : summaryError ? '--' : (summary?.todayCount ?? (sumCount('pending', 'pendiente') || totalRequests))
  const reqChange = summary?.todayChange ?? 8
  const reqTrend = summaryLoading ? '' : summaryError ? '' : `${reqChange >= 0 ? '+' : ''}${reqChange}% vs ayer`

  const advVal = summaryLoading ? '...' : summaryError ? '--' : fmt(summary?.todayAmount ?? sumTotal('paid', 'pagado', 'processed', 'completed'))
  const advChange = summary?.todayAmountChange ?? -3
  const advTrend = summaryLoading ? '' : summaryError ? '' : `${advChange >= 0 ? '+' : ''}${advChange}% vs ayer`

  const fundVal = fundLoading ? '...' : fundError ? '--' : fmt(fund?.balance ?? 0)
  const fundChange = fund?.change ?? 5
  const fundTrend = fundLoading ? '' : fundError ? '' : `${fundChange >= 0 ? '+' : ''}${fundChange}% este mes`

  const sFortnight = statisticsLoading ? '...' : statisticsError ? '--' : fmt(statistics?.fortnightAmount ?? 0)
  const sFortChange = statistics?.fortnightChange ?? 12
  const sFortTrend = statisticsLoading ? '' : statisticsError ? '' : `${sFortChange >= 0 ? '+' : ''}${sFortChange}%`

  const sBenefit = statisticsLoading ? '...' : statisticsError ? '--' : `${statistics?.benefitPercentage ?? 67}%`
  const sBenChange = statistics?.benefitChange ?? 8
  const sBenTrend = statisticsLoading ? '' : statisticsError ? '' : `${sBenChange >= 0 ? '+' : ''}${sBenChange}%`

  const sComm = statisticsLoading ? '...' : statisticsError ? '--' : fmt(statistics?.commissionCost ?? 0)
  const sCommPerTx = statisticsLoading ? '' : statisticsError ? '' : fmt(statistics?.commissionPerTransaction ?? 1.50)

  return (
    <div>
      {onboarding && (
        <div className="onboarding-banner">
          <div className="onboarding-content">
            <span className="material-symbols-outlined onboarding-icon">celebration</span>
            <div className="onb-text">
              <h3>¡Bienvenido a SueldoAlDía!</h3>
              <p>Sigue estos pasos para configurar tu plataforma:</p>
              <div className="onboarding-steps">
                <div className="onb-step done">
                  <span className="material-symbols-outlined">check_circle</span>
                  Conectar API de nómina
                </div>
                <div className="onb-step done">
                  <span className="material-symbols-outlined">check_circle</span>
                  Cargar empleados
                </div>
                <div className="onb-step active">
                  <span className="material-symbols-outlined">radio_button_checked</span>
                  Configurar fondo de garantía
                </div>
                <div className="onb-step">
                  <span className="material-symbols-outlined">radio_button_unchecked</span>
                  Invitar a tu equipo
                </div>
              </div>
            </div>
            <button className="onboarding-close" onClick={() => setOnboarding(false)}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <div className="onb-progress">
            <div className="onb-progress-bar" style={{ width: '50%' }} />
          </div>
        </div>
      )}

      <div className="dash-page-header">
        <div>
          <h1>Tablero de Control</h1>
          <p className="dash-page-sub">Monitoreo en tiempo real de la operación</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-outline btn-sm" onClick={handleExport}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
            Exportar
          </button>
          <button className="btn btn-primary btn-sm" onClick={fetchAll}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
            Actualizar
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>groups</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{empVal}</span>
            <span className="kpi-label">Empleados activos</span>
            <span className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              {empTrend}
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>bolt</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{reqVal}</span>
            <span className="kpi-label">Solicitudes hoy</span>
            <span className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              {reqTrend}
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#7c3aed' }}>payments</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{advVal}</span>
            <span className="kpi-label">Adelantos del día</span>
            <span className={`kpi-trend ${advChange >= 0 ? 'up' : 'down'}`}>
              <span className="material-symbols-outlined">{advChange >= 0 ? 'trending_up' : 'trending_down'}</span>
              {advTrend}
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
            <span className="material-symbols-outlined" style={{ color: '#d97706' }}>account_balance</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{fundVal}</span>
            <span className="kpi-label">Fondo de garantía</span>
            <span className={`kpi-trend ${fundChange >= 0 ? 'up' : 'down'}`}>
              <span className="material-symbols-outlined">{fundChange >= 0 ? 'trending_up' : 'trending_down'}</span>
              {fundTrend}
            </span>
          </div>
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Solicitudes por estado</h2>
            <span className="dash-card-badge">{totalRequests} en total</span>
          </div>
          {totalRequests === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#c2410c', fontSize: '0.88rem' }}>
              <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem', display: 'block', marginBottom: 6 }}>donut_large</span>
              Aún no hay solicitudes registradas.
            </div>
          ) : (
            <DonutChart
              data={statusDonut}
              centerValue={totalRequests}
              centerLabel="Solicitudes"
            />
          )}
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Acciones rápidas</h2>
          </div>
          <div className="quick-actions">
            <button className="qa-btn" onClick={() => navigate('/panel/empleados')}>
              <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
                <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>person_add</span>
              </span>
              <span className="qa-label">Nuevo empleado</span>
            </button>
            <button className="qa-btn" onClick={() => navigate('/panel/finanzas')}>
              <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
                <span className="material-symbols-outlined" style={{ color: '#059669' }}>payments</span>
              </span>
              <span className="qa-label">Revisar solicitudes</span>
            </button>
            <button className="qa-btn" onClick={() => navigate('/panel/reportes')}>
              <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
                <span className="material-symbols-outlined" style={{ color: '#7c3aed' }}>description</span>
              </span>
              <span className="qa-label">Generar reporte</span>
            </button>
            <button className="qa-btn" onClick={() => navigate('/panel/soporte')}>
              <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
                <span className="material-symbols-outlined" style={{ color: '#d97706' }}>support_agent</span>
              </span>
              <span className="qa-label">Soporte</span>
            </button>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Solicitudes Recientes</h2>
          <div className="dash-header-right">
            <span className="dash-card-badge">En tiempo real</span>
          </div>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Monto</th>
                <th>Días trabajados</th>
                <th>Estado</th>
                <th>Hora</th>
              </tr>
            </thead>
            <tbody>
              {transactionsLoading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                    Cargando solicitudes...
                  </td>
                </tr>
              ) : transactionsError ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#ef4444' }}>
                    Error al cargar solicitudes
                  </td>
                </tr>
              ) : recentRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                    No hay solicitudes recientes
                  </td>
                </tr>
              ) : (
                recentRequests.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <div className="emp-cell">
                        <div className="emp-avatar" style={{ background: r.color }}>{r.initials}</div>
                        <span className="emp-name">{r.name}</span>
                      </div>
                    </td>
                    <td className="td-monto">${r.monto.toFixed(2)}</td>
                    <td>{r.dias}</td>
                    <td>
                      <span className={`status-badge ${r.estado === 'Pagado' ? 'success' : r.estado === 'Pendiente' ? 'warning' : 'error'}`}>
                        <span className="material-symbols-outlined status-icon">
                          {r.estado === 'Pagado' ? 'check_circle' : r.estado === 'Pendiente' ? 'schedule' : 'cancel'}
                        </span>
                        {r.estado}
                      </span>
                    </td>
                    <td className="td-hora">{r.hora}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dash-card-grid">
        <div className="dash-card summary-card">
          <div className="summary-icon" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>trending_up</span>
          </div>
          <div className="summary-body">
            <span className="summary-label">Adelantos esta quincena</span>
            <span className="stat-large">{sFortnight}</span>
            <div className="summary-footer">
              <span className={`summary-change ${sFortChange >= 0 ? 'up' : 'down'}`}>
                <span className="material-symbols-outlined">{sFortChange >= 0 ? 'arrow_upward' : 'arrow_downward'}</span>
                {sFortTrend}
              </span>
              <span className="summary-comp">vs. quincena anterior</span>
            </div>
          </div>
        </div>
        <div className="dash-card summary-card">
          <div className="summary-icon" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>group_work</span>
          </div>
          <div className="summary-body">
            <span className="summary-label">Empleados que usan el beneficio</span>
            <span className="stat-large">{sBenefit}</span>
            <div className="summary-footer">
              <span className={`summary-change ${sBenChange >= 0 ? 'up' : 'down'}`}>
                <span className="material-symbols-outlined">{sBenChange >= 0 ? 'arrow_upward' : 'arrow_downward'}</span>
                {sBenTrend}
              </span>
              <span className="summary-comp">respecto al mes pasado</span>
            </div>
          </div>
        </div>
        <div className="dash-card summary-card">
          <div className="summary-icon" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#7c3aed' }}>receipt_long</span>
          </div>
          <div className="summary-body">
            <span className="summary-label">Costo total en comisiones</span>
            <span className="stat-large">{sComm}</span>
            <div className="summary-footer">
              <span className="summary-change neutral">
                <span className="material-symbols-outlined">remove</span>
                {sCommPerTx}
              </span>
              <span className="summary-comp">costo fijo por transacción</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardHome