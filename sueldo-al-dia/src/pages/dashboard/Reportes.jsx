import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { printDocument } from '../../utils/printDocument'

const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const fmtMoney = (v) => v == null ? '—' : `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const iconMap = {
  PDF: { icon: 'description', color: '#ef4444' },
  Excel: { icon: 'table_chart', color: '#059669' },
  CSV: { icon: 'csv', color: '#2563eb' },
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

function Reportes() {
  const { user } = useAuth()
  const userRole = user?.role
  const isViewer = userRole === 'empresa_viewer'
  
  const [period, setPeriod] = useState('mensual')
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [analytics, setAnalytics] = useState(null)
  const [reports, setReports] = useState([])

  useEffect(() => {
    if (!user?.companyId) return
    const cid = user.companyId
    Promise.all([
      api.get(`/companies/${cid}/reports/analytics`),
      api.get(`/companies/${cid}/reports`),
    ]).then(([a, r]) => {
      setAnalytics(a.data)
      setReports(r.data)
    }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }, [user?.companyId])

  const monthData = analytics?.monthData ?? []
  const maxVal = Math.max(...monthData, 1)
  const deptData = analytics?.deptData ?? []
  const kpi = analytics?.kpi ?? {}

  const filtered = reports.filter(r =>
    !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.type.toLowerCase().includes(search.toLowerCase())
  )

  const handleGenerate = () => {
    if (!user?.companyId) return
    api.post(`/companies/${user.companyId}/reports/generate`, { periodStart: '', periodEnd: '' }).then(() => {
      return api.get(`/companies/${user.companyId}/reports`)
    }).then(r => setReports(r.data)).catch(err => console.error('Error generando reporte:', err))
  }

  // Genera un PDF real del reporte (vía impresión del navegador)
  const handleDownloadPDF = (r) => {
    const body = `
      <div class="kv"><span>Reporte</span><strong>${r.name}</strong></div>
      <div class="kv"><span>Tipo</span><strong>${r.type}</strong></div>
      <div class="kv"><span>Período</span><strong>${r.period}</strong></div>
      <div class="kv"><span>Generado</span><strong>${r.date}</strong></div>
      <h2>Resumen del período</h2>
      <table>
        <thead><tr><th>Concepto</th><th>Monto</th></tr></thead>
        <tbody>
          <tr><td>Total adelantos</td><td>${fmtMoney(r.totalAdvances)}</td></tr>
          <tr><td>Total comisiones</td><td>${fmtMoney(r.totalCommissions)}</td></tr>
          <tr class="total-row"><td>Total a descontar de nómina</td><td>${fmtMoney(Number(r.totalAdvances || 0) + Number(r.totalCommissions || 0))}</td></tr>
        </tbody>
      </table>
      <p>Este reporte consolida los adelantos pagados durante el período indicado. La empresa debe descontar el total de la nómina final de los empleados correspondientes.</p>
    `
    printDocument(`Reporte de deducciones — ${r.period || r.name}`, body)
  }

  const handleDownloadCSV = (r) => {
    const rows = [
      ['Nombre', 'Tipo', 'Período', 'Generado', 'Total Adelantos', 'Total Comisiones'],
      [r.name, r.type, r.period, r.date, r.totalAdvances ?? '', r.totalCommissions ?? ''],
    ]
    const safe = (r.name || 'reporte').replace(/[^a-z0-9_-]+/gi, '_')
    downloadCSV(`${safe}.csv`, rows)
  }

  const [scheduleMsg, setScheduleMsg] = useState('')
  const handleSchedule = () => {
    setScheduleMsg('El envío automático de reportes por correo estará disponible al conectar el módulo de correo. Por ahora puedes generar y descargar cada reporte manualmente.')
    setTimeout(() => setScheduleMsg(''), 6000)
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Reportes y Analytics</h1>
          <p className="dash-page-sub">Visualiza tendencias, compara períodos y exporta datos avanzados</p>
        </div>
        <div className="dash-header-actions">
          {isViewer && (
            <span className="dash-badge" style={{ background: '#7c3aed', color: 'white', padding: '6px 14px', marginRight: 8 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 16, marginRight: 4 }}>visibility</span>
              Solo lectura
            </span>
          )}
          <button 
            className="btn btn-primary btn-sm" 
            onClick={handleGenerate}
            disabled={isViewer}
            style={isViewer ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
            Exportar reporte
          </button>
          <button 
            className="btn btn-outline btn-sm" 
            onClick={handleSchedule}
            disabled={isViewer}
            style={isViewer ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>schedule</span>
            Programar envío
          </button>
        </div>
      </div>

      {scheduleMsg && (
        <div style={{ background: '#fff7ed', color: '#9a3412', border: '1px solid #ffedd5', padding: '0.75rem 1rem', borderRadius: 10, fontSize: '0.88rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="material-symbols-outlined" style={{ color: '#f97316' }}>schedule_send</span>
          {scheduleMsg}
        </div>
      )}

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>trending_up</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{fmtMoney(kpi.totalVolume)}</span>
            <span className="kpi-label">Volumen total del período</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>show_chart</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{fmtMoney(kpi.avgMonthly)}</span>
            <span className="kpi-label">Promedio mensual</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
            <span className="material-symbols-outlined" style={{ color: '#d97706' }}>receipt_long</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{fmtMoney(kpi.commissions)}</span>
            <span className="kpi-label">Comisiones generadas</span>
            <span className="kpi-label" style={{ fontSize: '0.72rem', color: '#c2410c' }}>{analytics?.total ?? 0} transacciones</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>group</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{kpi.adoptionRate != null ? `${kpi.adoptionRate}%` : '—'}</span>
            <span className="kpi-label">Tasa de adopción</span>
          </div>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <div className="period-group">
            <button className={`period-btn ${period === 'semanal' ? 'active' : ''}`} onClick={() => setPeriod('semanal')}>Semanal</button>
            <button className={`period-btn ${period === 'mensual' ? 'active' : ''}`} onClick={() => setPeriod('mensual')}>Mensual</button>
            <button className={`period-btn ${period === 'trimestral' ? 'active' : ''}`} onClick={() => setPeriod('trimestral')}>Trimestral</button>
          </div>
        </div>
        <div className="dash-search">
          <span className="material-symbols-outlined dash-search-icon">search</span>
          <input type="text" placeholder="Buscar reportes..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button className="dash-search-clear" onClick={() => setSearch('')}><span className="material-symbols-outlined">close</span></button>}
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Adelantos por mes</h2>
            <span className="dash-card-badge">2026</span>
          </div>
          <div className="chart-container" style={{ paddingTop: 4 }}>
            <div className="chart-bars" style={{ height: 200 }}>
              {months.map((m, i) => (
                <div key={m} className="chart-col">
                  <span className="chart-val">${(monthData[i] / 1000).toFixed(0)}k</span>
                  <div className="chart-bar-wrap">
                    <div
                      className="chart-bar"
                      style={{
                        height: `${(monthData[i] / maxVal) * 100}%`,
                        background: monthData[i] > 0
                          ? (i === 5 ? 'linear-gradient(to top, #f97316, #fb923c)' : 'linear-gradient(to top, #f97316, #fed7aa)')
                          : 'transparent',
                      }}
                    />
                  </div>
                  <span className="chart-label">{m}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Distribución por departamento</h2>
            <span className="dash-card-badge">Este mes</span>
          </div>
          <div className="dept-distribution">
            {deptData.map((d, i) => (
              <div key={i} className="dept-dist-row">
                <div className="dept-dist-header">
                  <div className="dept-dist-dot" style={{ background: d.color }} />
                  <span className="dept-dist-name">{d.name}</span>
                  <span className="dept-dist-pct">{d.pct}%</span>
                </div>
                <div className="dept-dist-bar">
                  <div className="dept-dist-fill" style={{ width: `${d.pct}%`, background: d.color }} />
                </div>
                <span className="dept-dist-amount">${d.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Reportes guardados</h2>
          <div className="dash-header-right">
            <span className="dash-card-badge">{filtered.length} archivos</span>
          </div>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Período</th>
                <th>Generado</th>
                <th style={{ width: 120 }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>No se encontraron reportes</td></tr>
              ) : filtered.map((r, i) => (
                <tr key={i}>
                  <td>
                    <div className="emp-cell">
                      <span className="report-icon" style={{ background: `${(iconMap[r.type]?.color ?? '#475569')}20`, color: iconMap[r.type]?.color ?? '#475569' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{iconMap[r.type]?.icon ?? 'description'}</span>
                      </span>
                      <span className="emp-name">{r.name}</span>
                    </div>
                  </td>
                  <td><span className="dept-badge">{r.type}</span></td>
                  <td>{r.period}</td>
                  <td><span className="td-hora">{r.date}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-sm btn-primary" onClick={() => handleDownloadPDF(r)} title="Descargar PDF">
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>picture_as_pdf</span>PDF
                      </button>
                      <button className="btn btn-sm btn-outline" onClick={() => handleDownloadCSV(r)} title="Descargar CSV">CSV</button>
                    </div>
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

export default Reportes
