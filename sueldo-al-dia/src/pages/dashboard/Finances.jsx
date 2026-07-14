import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

function downloadFile(filename, rows, mime = 'text/csv;charset=utf-8;') {
  const csv = rows.map(r => r.map(c => {
    const v = c == null ? '' : String(c)
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function Finances() {
  const { user } = useAuth()
  const [period, setPeriod] = useState('quincenal')
  const [showCalendar, setShowCalendar] = useState(false)
  const [search, setSearch] = useState('')
  const [accountData, setAccountData] = useState(null)
  const [deductions, setDeductions] = useState([])
  const [totals, setTotals] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [reconcileMsg, setReconcileMsg] = useState(null)

  const loadData = (companyId, p = period) => {
    // Cargar estado de cuenta
    api.get(`/companies/${companyId}/finances/account-statement`, { params: { period: p } })
      .then(res => {
        setAccountData(res.data)
      })
      .catch(err => {
        console.error('Error cargando estado de cuenta:', err)
      })

    // Cargar deducciones
    api.get(`/companies/${companyId}/finances/deductions`, { params: { period: p } })
      .then(res => {
        setDeductions(res.data.deductions || [])
        setTotals(res.data.totales || null)
      })
      .catch(err => {
        console.error('Error cargando deducciones:', err)
      })

    // Cargar transacciones
    api.get(`/companies/${companyId}/finances/transactions`, { params: { period: p } })
      .then(res => {
        setTransactions(res.data || [])
      })
      .catch(err => {
        console.error('Error cargando transacciones:', err)
      })
  }

  useEffect(() => {
    if (!user?.companyId) return
    loadData(user.companyId, period)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.companyId, period])

  const changePeriod = (p) => {
    setPeriod(p)
  }

  const exportTransactionsCSV = (ext = 'csv') => {
    const rows = [['Fecha', 'Empleado', 'Cédula', 'Solicitado', 'Comisión', 'Enviado', 'Método', 'Estado']]
    filteredTransactions.forEach(t => rows.push([t.date, t.name, t.ci, t.monto, t.comision, (t.monto - t.comision), t.metodo, t.estado]))
    downloadFile(`transacciones-finanzas.${ext}`, rows, ext === 'xls' ? 'application/vnd.ms-excel' : 'text/csv;charset=utf-8;')
  }

  const exportDeductionsCSV = (ext = 'csv') => {
    const rows = [['Empleado', 'Cédula', 'Adelantos', 'Comisión', 'Total a descontar']]
    deductions.forEach(r => rows.push([r.name, r.ci, r.adelanto, r.comision, (r.adelanto + r.comision)]))
    if (totals) rows.push(['Totales', '', totals.adelantos, totals.comisiones, totals.totalDescontar])
    downloadFile(`reporte-deducciones.${ext}`, rows, ext === 'xls' ? 'application/vnd.ms-excel' : 'text/csv;charset=utf-8;')
  }

  const handleGenerateReport = () => {
    if (!user?.companyId) return
    api.post(`/companies/${user.companyId}/finances/reports/generate`, { periodStart: '', periodEnd: '' })
      .then(() => {
        exportDeductionsCSV('csv')
        loadData(user.companyId, period)
      })
      .catch(err => {
        console.error('Error generando reporte:', err)
        exportDeductionsCSV('csv')
      })
  }

  // Cierre de quincena real: concilia adelantos pagados y libera el fondo comprometido
  const handleReconcile = () => {
    if (!user?.companyId) return
    if (!window.confirm('¿Cerrar la quincena? Se conciliarán todos los adelantos pagados y se liberará el fondo comprometido.')) return
    setReconcileMsg(null)
    api.post(`/companies/${user.companyId}/finances/close-fortnight`)
      .then(res => {
        const d = res.data
        setReconcileMsg(`Cierre completado: ${d.reconciled} adelantos conciliados por $${Number(d.totalAdvances).toFixed(2)}. Total a descontar de nómina: $${Number(d.totalToDeduct).toFixed(2)}. Fondo liberado: $${Number(d.fundReleased).toFixed(2)}.`)
        loadData(user.companyId, period)
      })
      .catch(err => {
        setReconcileMsg(err.response?.data?.error || 'No se pudo cerrar la quincena')
      })
  }

  const summary = accountData?.summary || {}
  const statement = accountData?.statement || {}
  const periodInfo = accountData?.period || {}
  const periodLabel = period === 'diario' ? 'Hoy' : period === 'quincenal' ? (periodInfo.dateRange || '01-15 Jun 2026') : (periodInfo.month || 'Junio 2026')
  const filteredTransactions = transactions.filter(t =>
    !search || t.name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Finanzas</h1>
          <p className="dash-page-sub">Concilia los adelantos con tu pago de nómina final</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-primary btn-sm" onClick={handleGenerateReport}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
            Descargar reporte
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => exportTransactionsCSV('xls')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>table_chart</span>
            Exportar Excel
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>payments</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${(summary.adelantosActuales || 0).toLocaleString()}</span>
            <span className="kpi-label">Adelantos esta quincena</span>
            <span className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              +{summary.crecimientoAdelantos || 12}% vs quincena anterior
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#2563eb' }}>receipt_long</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${(summary.comisionesGeneradas || 0).toFixed(2)}</span>
            <span className="kpi-label">Comisiones generadas</span>
            <span className="kpi-trend neutral">
              <span className="material-symbols-outlined">remove</span>
              ${(summary.comisionPorTransaccion || 1.50).toFixed(2)} por transacción
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>trending_up</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${(summary.quincenaAnterior || 0).toLocaleString()}</span>
            <span className="kpi-label">Quincena anterior</span>
            <span className="kpi-trend down">
              <span className="material-symbols-outlined">trending_down</span>
              -{summary.decrementoQuincenaAnterior || 10.7}% vs actual
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#d97706' }}>account_balance</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${(summary.depositoGarantia || 0).toLocaleString()}</span>
            <span className="kpi-label">Depósito de garantía</span>
            <span className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              +{summary.crecimientoGarantia || 5}% este mes
            </span>
          </div>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <div className="period-group">
            <button className={`period-btn ${period === 'diario' ? 'active' : ''}`} onClick={() => changePeriod('diario')}>Diario</button>
            <button className={`period-btn ${period === 'quincenal' ? 'active' : ''}`} onClick={() => changePeriod('quincenal')}>Quincenal</button>
            <button className={`period-btn ${period === 'mensual' ? 'active' : ''}`} onClick={() => changePeriod('mensual')}>Mensual</button>
          </div>
          <div className="period-selector">
            <button className="btn btn-sm btn-outline" onClick={() => setShowCalendar(!showCalendar)}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>calendar_month</span>
              {periodLabel}
            </button>
            {showCalendar && (
              <div className="calendar-dropdown">
                <div className="calendar-header">
                  <button className="btn btn-sm btn-outline"><span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_left</span></button>
                  <span>Junio 2026</span>
                  <button className="btn btn-sm btn-outline"><span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_right</span></button>
                </div>
                <div className="calendar-grid">
                  {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'].map(d => <span key={d} className="cal-day-header">{d}</span>)}
                  {Array.from({ length: 30 }, (_, i) => (
                    <span key={i} className={`cal-day ${i + 1 === 4 ? 'active' : ''} ${i + 1 >= 15 ? 'muted' : ''}`}>{i + 1}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="dash-search">
          <span className="material-symbols-outlined dash-search-icon">search</span>
          <input type="text" placeholder="Buscar transacción..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="dash-search-clear" onClick={() => setSearch('')}><span className="material-symbols-outlined">close</span></button>}
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Estado de Cuenta</h2>
            <span className="dash-card-badge">Quincena actual</span>
          </div>
          <div className="account-rows">
            <div className="account-row">
              <div className="account-row-left">
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#64748b' }}>account_balance</span>
                <span>Saldo inicial</span>
              </div>
              <span className="acc-amount">${(statement.saldoInicial || 0).toFixed(2)}</span>
            </div>
            <div className="account-row">
              <div className="account-row-left">
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#ef4444' }}>arrow_upward</span>
                <span>Adelantos realizados</span>
              </div>
              <span className="acc-amount negative">-${(statement.adelantosRealizados || 0).toFixed(2)}</span>
            </div>
            <div className="account-row">
              <div className="account-row-left">
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#ef4444' }}>receipt</span>
                <span>Comisiones (${(summary.comisionPorTransaccion || 1.50).toFixed(2)} c/u)</span>
              </div>
              <span className="acc-amount negative">-${(statement.comisiones || 0).toFixed(2)}</span>
            </div>
            <div className="account-row total">
              <div className="account-row-left">
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#059669' }}>account_balance_wallet</span>
                <span><strong>Saldo disponible</strong></span>
              </div>
              <span className="acc-amount" style={{ color: '#059669', fontWeight: 800 }}>${(statement.saldoDisponible || 0).toFixed(2)}</span>
            </div>
          </div>
          <div className="account-bar-section">
            <div className="account-bar-header">
              <span>Saldo utilizado</span>
              <span className="account-bar-pct">{(statement.saldoUtilizadoPct || 0).toFixed(1)}%</span>
            </div>
            <div className="account-bar">
              <div className="account-bar-fill" style={{ width: `${statement.saldoUtilizadoPct || 0}%` }} />
            </div>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Próximo corte de nómina</h2>
            <span className="dash-card-badge">Cuenta regresiva</span>
          </div>
          <div className="countdown-display">
            <div className="countdown-number">{periodInfo.diasRestantes || 11}</div>
            <div className="countdown-unit">días</div>
          </div>
          <p className="stat-comp" style={{ textAlign: 'center' }}>Fecha estimada: <strong>{periodInfo.fechaCorte || '15 de julio, 2026'}</strong></p>
          <div className="countdown-actions">
            <button className="btn btn-primary btn-sm" onClick={handleReconcile}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>task_alt</span>
              Cerrar quincena
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => setShowCalendar(!showCalendar)}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>calendar_month</span>
              Ver calendario
            </button>
          </div>
          {reconcileMsg && (
            <div className="alert-item info" style={{ marginTop: 12 }}>
              <span className="material-symbols-outlined" style={{ color: '#0284c7', fontSize: 22 }}>info</span>
              <div><p>{reconcileMsg}</p></div>
            </div>
          )}
        </div>
      </div>

      <div className="dash-card deduction-report">
        <div className="dash-card-header">
          <h2>Reporte de Deducciones</h2>
          <span className="dash-card-badge">Módulo 3 — Esquema Financiero</span>
        </div>
        <p className="dash-card-desc">
          Al final de la quincena, el sistema genera un reporte con todos los adelantos y comisiones para que la empresa descuente del pago final del trabajador.
        </p>

        <div className="formula-box">
          <div className="formula">
            <strong>Monto Enviado = Monto Solicitado – Comisión Fija</strong>
          </div>
          <div className="formula-row">
            <div className="formula-term">
              <span className="term-label">Solicitado</span>
              <span className="term-val">${deductions.length > 0 ? deductions[0].adelanto.toFixed(2) : '85.00'}</span>
            </div>
            <div className="formula-op">−</div>
            <div className="formula-term">
              <span className="term-label">Comisión fija</span>
              <span className="term-val" style={{ color: '#ef4444' }}>${deductions.length > 0 ? deductions[0].comision.toFixed(2) : '1.50'}</span>
            </div>
            <div className="formula-op">=</div>
            <div className="formula-term highlight">
              <span className="term-label">Enviado al trabajador</span>
              <span className="term-val">${deductions.length > 0 ? (deductions[0].adelanto - deductions[0].comision).toFixed(2) : '83.50'}</span>
            </div>
          </div>
        </div>

        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Cédula</th>
                <th>Adelantos</th>
                <th>Comisión</th>
                <th>Total a descontar</th>
              </tr>
            </thead>
            <tbody>
              {deductions.map((r, i) => (
                <tr key={i}>
                  <td><span className="emp-name">{r.name}</span></td>
                  <td>{r.ci}</td>
                  <td>${r.adelanto.toFixed(2)}</td>
                  <td>${r.comision.toFixed(2)}</td>
                  <td className="td-monto">${(r.adelanto + r.comision).toFixed(2)}</td>
                </tr>
              ))}
              <tr className="deduction-total">
                <td colSpan="2"><strong>Totales de la quincena</strong></td>
                <td className="td-monto"><strong>${(totals?.adelantos || 0).toFixed(2)}</strong></td>
                <td><strong>${(totals?.comisiones || 0).toFixed(2)}</strong></td>
                <td className="td-monto"><strong>${(totals?.totalDescontar || 0).toFixed(2)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="deduction-actions">
          <button className="btn btn-primary" onClick={() => exportDeductionsCSV('csv')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>picture_as_pdf</span>
            Descargar PDF
          </button>
          <button className="btn btn-outline" onClick={() => exportDeductionsCSV('xls')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>table_chart</span>
            Descargar Excel
          </button>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Historial de transacciones</h2>
          <span className="dash-card-badge">{period === 'diario' ? 'Hoy' : period === 'quincenal' ? 'Últimos 15 días' : 'Este mes'}</span>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Empleado</th>
                <th>Solicitado</th>
                <th>Comisión</th>
                <th>Enviado</th>
                <th>Método</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((t, i) => (
                <tr key={i}>
                  <td>{t.date}</td>
                  <td><span className="emp-name">{t.name}</span></td>
                  <td>${t.monto.toFixed(2)}</td>
                  <td>${t.comision.toFixed(2)}</td>
                  <td className="td-monto">${(t.monto - t.comision).toFixed(2)}</td>
                  <td>{t.metodo}</td>
                  <td>
                    <span className={`status-badge ${t.estado === 'Pagado' ? 'success' : 'error'}`}>
                      <span className="material-symbols-outlined status-icon">{t.estado === 'Pagado' ? 'check_circle' : 'cancel'}</span>
                      {t.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Finances
