import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtNum = (v) => Number(v || 0).toLocaleString('en-US')
const fmtPct = (v) => `${(v || 0).toFixed(1)}%`

const TABS = [
  { key: 'transacciones', label: 'Transacciones', icon: 'receipt_long' },
  { key: 'comisiones', label: 'Comisiones', icon: 'payments' },
  { key: 'empresas', label: 'Empresas', icon: 'business' },
  { key: 'adopcion', label: 'Adopción', icon: 'group_add' },
  { key: 'morosidad', label: 'Morosidad', icon: 'warning' },
  { key: 'crecimiento', label: 'Crecimiento', icon: 'trending_up' },
  { key: 'comparativa', label: 'Comparativa', icon: 'compare_arrows' },
]

export default function AdminReportesAvanzado() {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 6)
    return d.toISOString().split('T')[0]
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0])
  const [activeTab, setActiveTab] = useState('transacciones')
  const [reportData, setReportData] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const fetchReportData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [reportsRes, analyticsRes] = await Promise.all([
        api.get('/admin/reports', { params: { startDate, endDate, type: 'detailed' } }),
        api.get('/admin/analytics'),
      ])
      setReportData(reportsRes.data)
      setAnalytics(analyticsRes.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar los reportes')
      setToast({ type: 'error', message: 'Error al cargar los reportes' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReportData()
  }, [])

  const handleGenerate = () => {
    fetchReportData()
  }

  const exportCSV = () => {
    if (!reportData) return
    try {
      const section = reportData[activeTab] || reportData
      const rows = Array.isArray(section) ? section : [section]
      if (rows.length === 0) {
        setToast({ type: 'warning', message: 'No hay datos para exportar' })
        return
      }
      const headers = Object.keys(rows[0])
      const csv = [
        headers.join(','),
        ...rows.map(row => headers.map(h => {
          const val = row[h]
          if (typeof val === 'string' && val.includes(',')) return `"${val}"`
          return val ?? ''
        }).join(','))
      ].join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `reporte_${activeTab}_${endDate}.csv`
      link.click()
      URL.revokeObjectURL(url)
      setToast({ type: 'success', message: 'CSV exportado correctamente' })
    } catch {
      setToast({ type: 'error', message: 'Error al exportar CSV' })
    }
  }

  const exportPDF = async () => {
    if (!reportData) return
    try {
      const { default: jsPDF } = await import('jspdf')
      await import('jspdf-autotable')
      const doc = new jsPDF('p', 'mm', 'a4')
      const tabLabel = TABS.find(t => t.key === activeTab)?.label || activeTab

      doc.setFontSize(16)
      doc.text(`Reporte: ${tabLabel}`, 14, 15)
      doc.setFontSize(10)
      doc.text(`Periodo: ${startDate} al ${endDate}`, 14, 22)
      doc.text(`Generado: ${new Date().toLocaleDateString()}`, 14, 28)

      const section = reportData[activeTab] || reportData
      const rows = Array.isArray(section) ? section : [section]

      if (rows.length > 0) {
        const headers = Object.keys(rows[0])
        const body = rows.map(row => headers.map(h => {
          const val = row[h]
          return val === null || val === undefined ? '' : String(val)
        }))
        doc.autoTable({
          head: [headers],
          body,
          startY: 34,
          styles: { fontSize: 8 },
          headStyles: { fillColor: [249, 115, 22] },
        })
      }

      doc.save(`reporte_${activeTab}_${endDate}.pdf`)
      setToast({ type: 'success', message: 'PDF exportado correctamente' })
    } catch {
      setToast({ type: 'error', message: 'Error al exportar PDF' })
    }
  }

  const summary = reportData?.summary || {}
  const transactions = reportData?.transactions || reportData?.transacciones || []
  const commissions = reportData?.commissions || reportData?.comisiones || []
  const companies = reportData?.companies || reportData?.empresas || []
  const adoption = reportData?.adoption || reportData?.adopcion || []
  const delinquency = reportData?.delinquency || reportData?.morosidad || []
  const growth = reportData?.growth || reportData?.crecimiento || []
  const comparison = reportData?.comparison || reportData?.comparativa || []

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1a1a1a', margin: 0 }}>
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: '8px', color: '#f97316' }}>analytics</span>
            Reportes y Analíticas Avanzadas
          </h1>
          <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: '14px' }}>
            Panel de reportes detallados para super administradores
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={exportCSV} disabled={!reportData}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px', marginRight: '4px' }}>download</span>
            CSV
          </button>
          <button className="btn btn-outline" onClick={exportPDF} disabled={!reportData}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px', marginRight: '4px' }}>picture_as_pdf</span>
            PDF
          </button>
        </div>
      </div>

      <div className="dash-card" style={{ marginBottom: '20px', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <label style={{ fontSize: '14px', fontWeight: 600, color: '#374151' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px', verticalAlign: 'middle', marginRight: '4px' }}>date_range</span>
            Período:
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', outline: 'none' }}
          />
          <span style={{ color: '#6b7280', fontSize: '14px' }}>a</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', outline: 'none' }}
          />
          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px', marginRight: '4px' }}>
              {loading ? 'hourglass_top' : 'refresh'}
            </span>
            Generar
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', overflowX: 'auto', paddingBottom: '4px' }}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`btn ${activeTab === tab.key ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setActiveTab(tab.key)}
            style={{
              whiteSpace: 'nowrap',
              borderRadius: '8px',
              fontSize: '13px',
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#f97316', animation: 'spin 1s linear infinite', display: 'inline-block' }}>progress_activity</span>
          <p style={{ color: '#6b7280', marginTop: '12px' }}>Cargando reportes...</p>
        </div>
      )}

      {error && !loading && (
        <div className="dash-card" style={{ padding: '40px', textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#ef4444' }}>error</span>
          <p style={{ color: '#374151', marginTop: '12px', fontSize: '16px', fontWeight: 600 }}>{error}</p>
          <button className="btn btn-primary" onClick={handleGenerate} style={{ marginTop: '12px' }}>Reintentar</button>
        </div>
      )}

      {!loading && !error && reportData && (
        <>
          {activeTab === 'transacciones' && (
            <TransaccionesReporte summary={summary} transactions={transactions} />
          )}
          {activeTab === 'comisiones' && (
            <ComisionesReporte commissions={commissions} summary={summary} />
          )}
          {activeTab === 'empresas' && (
            <EmpresasReporte companies={companies} />
          )}
          {activeTab === 'adopcion' && (
            <AdopcionReporte adoption={adoption} />
          )}
          {activeTab === 'morosidad' && (
            <MorosidadReporte delinquency={delinquency} />
          )}
          {activeTab === 'crecimiento' && (
            <CrecimientoReporte growth={growth} />
          )}
          {activeTab === 'comparativa' && (
            <ComparativaReporte comparison={comparison} />
          )}
        </>
      )}

      {!loading && !error && !reportData && (
        <div className="dash-card" style={{ padding: '60px', textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '64px', color: '#d1d5db' }}>assessment</span>
          <p style={{ color: '#6b7280', marginTop: '16px', fontSize: '16px' }}>
            Selecciona un rango de fechas y haz clic en <strong>Generar</strong> para ver los reportes.
          </p>
        </div>
      )}
    </div>
  )
}

function SummaryCard({ icon, label, value, color = '#f97316', sub }) {
  return (
    <div className="dash-card" style={{ padding: '20px', flex: '1 1 200px', minWidth: '180px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          width: '44px', height: '44px', borderRadius: '12px',
          background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '24px', color }}>{icon}</span>
        </div>
        <div>
          <p style={{ fontSize: '12px', color: '#6b7280', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</p>
          <p style={{ fontSize: '22px', fontWeight: 700, color: '#1a1a1a', margin: 0 }}>{value}</p>
          {sub && <p style={{ fontSize: '11px', color: '#10b981', margin: 0 }}>{sub}</p>}
        </div>
      </div>
    </div>
  )
}

function TransaccionesReporte({ summary, transactions }) {
  return (
    <div>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <SummaryCard icon="receipt_long" label="Total Transacciones" value={fmtNum(summary.totalTransactions || summary.total_transacciones || 0)} color="#f97316" />
        <SummaryCard icon="savings" label="Total Adelantos" value={fmtMoney(summary.totalAdvances || summary.total_adelantos || 0)} color="#10b981" />
        <SummaryCard icon="payments" label="Total Comisiones" value={fmtMoney(summary.totalCommissions || summary.total_comisiones || 0)} color="#8b5cf6" />
        <SummaryCard icon="calculate" label="Valor Promedio" value={fmtMoney(summary.avgValue || summary.valor_promedio || 0)} color="#3b82f6" />
      </div>

      <div className="dash-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: '#f97316' }}>show_chart</span>
          Tendencia Mensual de Transacciones
        </h3>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Mes</th>
                <th style={{ textAlign: 'right' }}>Transacciones</th>
                <th style={{ textAlign: 'right' }}>Monto Total</th>
                <th style={{ textAlign: 'right' }}>Comisiones</th>
                <th style={{ textAlign: 'right' }}>Promedio</th>
              </tr>
            </thead>
            <tbody>
              {(Array.isArray(transactions) ? transactions : transactions?.monthly || []).map((row, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 500 }}>{row.month || row.mes || `Mes ${i + 1}`}</td>
                  <td style={{ textAlign: 'right' }}>{fmtNum(row.count || row.transacciones || 0)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmtMoney(row.total || row.monto || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{fmtMoney(row.commissions || row.comisiones || 0)}</td>
                  <td style={{ textAlign: 'right' }}>{fmtMoney(row.avg || row.promedio || 0)}</td>
                </tr>
              ))}
              {(!Array.isArray(transactions) && !transactions?.monthly) && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin datos de tendencia disponibles</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function ComisionesReporte({ commissions, summary }) {
  const byCompany = commissions?.byCompany || commissions?.por_empresa || commissions || []
  const breakdown = commissions?.breakdown || commissions?.desglose || []

  return (
    <div>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <SummaryCard icon="payments" label="Total Comisiones" value={fmtMoney(summary.totalCommissions || summary.total_comisiones || 0)} color="#8b5cf6" />
        <SummaryCard icon="business" label="Empresas con Comisión" value={fmtNum(Array.isArray(byCompany) ? byCompany.length : 0)} color="#f97316" />
        <SummaryCard icon="trending_up" label="Comisión Promedio" value={fmtMoney(Array.isArray(byCompany) && byCompany.length > 0 ? (summary.totalCommissions || summary.total_comisiones || 0) / byCompany.length : 0)} color="#10b981" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
        <div className="dash-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="material-symbols-outlined" style={{ color: '#8b5cf6' }}>business</span>
            Comisiones por Empresa
          </h3>
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th style={{ textAlign: 'right' }}>Transacciones</th>
                  <th style={{ textAlign: 'right' }}>Comisión</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(byCompany) && byCompany.map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{row.company || row.empresa || row.name || `Empresa ${i + 1}`}</td>
                    <td style={{ textAlign: 'right' }}>{fmtNum(row.transactions || row.transacciones || 0)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#8b5cf6' }}>{fmtMoney(row.commission || row.comision || 0)}</td>
                  </tr>
                ))}
                {(!Array.isArray(byCompany) || byCompany.length === 0) && (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin datos disponibles</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dash-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="material-symbols-outlined" style={{ color: '#f97316' }}>pie_chart</span>
            Desglose de Comisiones
          </h3>
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th style={{ textAlign: 'right' }}>Monto</th>
                  <th style={{ textAlign: 'right' }}>%</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(breakdown) && breakdown.map((row, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{row.type || row.tipo || `Tipo ${i + 1}`}</td>
                    <td style={{ textAlign: 'right' }}>{fmtMoney(row.amount || row.monto || 0)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span className="status-badge" style={{
                        background: '#f9731615', color: '#f97316',
                        padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 600
                      }}>
                        {fmtPct(row.percentage || row.porcentaje || 0)}
                      </span>
                    </td>
                  </tr>
                ))}
                {(!Array.isArray(breakdown) || breakdown.length === 0) && (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin datos disponibles</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function EmpresasReporte({ companies }) {
  const list = Array.isArray(companies) ? companies : companies?.list || []
  const activeCount = list.filter(c => c.status === 'active' || c.estado === 'activa').length
  const inactiveCount = list.filter(c => c.status === 'inactive' || c.estado === 'inactiva').length

  return (
    <div>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <SummaryCard icon="business" label="Total Empresas" value={fmtNum(list.length)} color="#f97316" />
        <SummaryCard icon="check_circle" label="Activas" value={fmtNum(activeCount)} color="#10b981" />
        <SummaryCard icon="cancel" label="Inactivas" value={fmtNum(inactiveCount)} color="#ef4444" />
        <SummaryCard icon="percent" label="Tasa Actividad" value={fmtPct(list.length > 0 ? (activeCount / list.length) * 100 : 0)} color="#3b82f6" />
      </div>

      <div className="dash-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: '#f97316' }}>table_chart</span>
          Empresas Registradas
        </h3>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>NIT</th>
                <th style={{ textAlign: 'right' }}>Empleados</th>
                <th style={{ textAlign: 'right' }}>Transacciones</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c, i) => {
                const isActive = c.status === 'active' || c.estado === 'activa'
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{c.name || c.nombre || c.company || `Empresa ${i + 1}`}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '13px', color: '#6b7280' }}>{c.nit || c.taxId || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{fmtNum(c.employees || c.empleados || 0)}</td>
                    <td style={{ textAlign: 'right' }}>{fmtNum(c.transactions || c.transacciones || 0)}</td>
                    <td>
                      <span className={`status-badge ${isActive ? 'success' : 'error'}`} style={{
                        padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600
                      }}>
                        {isActive ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {list.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin empresas registradas</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function AdopcionReporte({ adoption }) {
  const list = Array.isArray(adoption) ? adoption : adoption?.byCompany || adoption?.por_empresa || []

  return (
    <div>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <SummaryCard icon="group_add" label="Tasa de Adopción Promedio" value={fmtPct(list.length > 0 ? list.reduce((a, c) => a + (c.rate || c.tasa || 0), 0) / list.length : 0)} color="#10b981" />
        <SummaryCard icon="business" label="Empresas Evaluadas" value={fmtNum(list.length)} color="#f97316" />
        <SummaryCard icon="star" label="Máxima Adopción" value={fmtPct(list.length > 0 ? Math.max(...list.map(c => c.rate || c.tasa || 0)) : 0)} color="#8b5cf6" />
      </div>

      <div className="dash-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: '#10b981' }}>speed</span>
          Tasa de Adopción por Empresa
        </h3>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empresa</th>
                <th style={{ textAlign: 'right' }}>Empleados Totales</th>
                <th style={{ textAlign: 'right' }}>Empleados Activos</th>
                <th style={{ textAlign: 'center' }}>Adopción</th>
                <th style={{ textAlign: 'right' }}>Tasa</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c, i) => {
                const rate = c.rate || c.tasa || 0
                const barColor = rate >= 70 ? '#10b981' : rate >= 40 ? '#f97316' : '#ef4444'
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{c.company || c.empresa || c.name || `Empresa ${i + 1}`}</td>
                    <td style={{ textAlign: 'right' }}>{fmtNum(c.totalEmployees || c.empleados_totales || 0)}</td>
                    <td style={{ textAlign: 'right' }}>{fmtNum(c.activeEmployees || c.empleados_activos || 0)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 8px' }}>
                        <div style={{
                          flex: 1, height: '8px', borderRadius: '4px',
                          background: '#e5e7eb', overflow: 'hidden'
                        }}>
                          <div style={{
                            width: `${Math.min(rate, 100)}%`, height: '100%',
                            borderRadius: '4px', background: barColor,
                            transition: 'width 0.5s ease'
                          }} />
                        </div>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span className={`status-badge ${rate >= 70 ? 'success' : rate >= 40 ? 'warning' : 'error'}`} style={{
                        padding: '2px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600
                      }}>
                        {fmtPct(rate)}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {list.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin datos de adopción disponibles</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function MorosidadReporte({ delinquency }) {
  const companies = delinquency?.companies || delinquency?.empresas || delinquency || []
  const rejectedTransactions = delinquency?.rejectedTransactions || delinquency?.rechazadas || []
  const summary = delinquency?.summary || {}

  return (
    <div>
      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <SummaryCard icon="warning" label="Empresas con Morosidad" value={fmtNum(Array.isArray(companies) ? companies.filter(c => (c.issues || c.problemas || 0) > 0).length : 0)} color="#ef4444" />
        <SummaryCard icon="cancel" label="Transacciones Rechazadas" value={fmtNum(summary.rejected || summary.rechazadas || (Array.isArray(rejectedTransactions) ? rejectedTransactions.length : 0))} color="#f97316" />
        <SummaryCard icon="trending_down" label="Tasa de Morosidad" value={fmtPct(summary.delinquencyRate || summary.tasa_morosidad || 0)} color="#8b5cf6" />
        <SummaryCard icon="attach_money" label="Monto en Mora" value={fmtMoney(summary.overdueAmount || summary.monto_mora || 0)} color="#ef4444" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
        <div className="dash-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="material-symbols-outlined" style={{ color: '#ef4444' }}>report_problem</span>
            Empresas con Problemas
          </h3>
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th style={{ textAlign: 'right' }}>Problemas</th>
                  <th style={{ textAlign: 'right' }}>Monto Afectado</th>
                  <th>Severidad</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(companies) && companies.map((c, i) => {
                  const issues = c.issues || c.problemas || 0
                  const sev = c.severity || c.severidad || (issues > 5 ? 'alta' : issues > 2 ? 'media' : 'baja')
                  return (
                    <tr key={i}>
                      <td style={{ fontWeight: 500 }}>{c.company || c.empresa || c.name || `Empresa ${i + 1}`}</td>
                      <td style={{ textAlign: 'right', color: '#ef4444', fontWeight: 600 }}>{fmtNum(issues)}</td>
                      <td style={{ textAlign: 'right' }}>{fmtMoney(c.amount || c.monto || 0)}</td>
                      <td>
                        <span className={`status-badge ${sev === 'alta' ? 'error' : sev === 'media' ? 'warning' : 'success'}`} style={{
                          padding: '2px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600, textTransform: 'capitalize'
                        }}>
                          {sev}
                        </span>
                      </td>
                    </tr>
                  )
                })}
                {(!Array.isArray(companies) || companies.length === 0) && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin empresas con morosidad</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dash-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="material-symbols-outlined" style={{ color: '#f97316' }}>block</span>
            Transacciones Rechazadas
          </h3>
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Empresa</th>
                  <th style={{ textAlign: 'right' }}>Monto</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(rejectedTransactions) && rejectedTransactions.map((tx, i) => (
                  <tr key={i}>
                    <td style={{ fontSize: '13px', color: '#6b7280' }}>{tx.date || tx.fecha || '-'}</td>
                    <td style={{ fontWeight: 500 }}>{tx.company || tx.empresa || '-'}</td>
                    <td style={{ textAlign: 'right' }}>{fmtMoney(tx.amount || tx.monto || 0)}</td>
                    <td>
                      <span className="status-badge error" style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '11px' }}>
                        {tx.reason || tx.motivo || 'Sin especificar'}
                      </span>
                    </td>
                  </tr>
                ))}
                {(!Array.isArray(rejectedTransactions) || rejectedTransactions.length === 0) && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin transacciones rechazadas</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function CrecimientoReporte({ growth }) {
  const months = Array.isArray(growth) ? growth : growth?.monthly || growth?.mensual || []
  const maxVal = months.length > 0 ? Math.max(...months.map(m => m.transactions || m.transacciones || m.total || 0)) : 100

  return (
    <div>
      <div className="dash-card" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: '#10b981' }}>bar_chart</span>
          Crecimiento Mensual de Transacciones
        </h3>

        {months.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <svg
              width={Math.max(months.length * 60, 400)}
              height={280}
              viewBox={`0 0 ${Math.max(months.length * 60, 400)} 280`}
              style={{ display: 'block' }}
            >
              {[0, 1, 2, 3, 4].map((i) => {
                const y = 240 - (i * 50)
                const val = Math.round((maxVal / 4) * i)
                return (
                  <g key={i}>
                    <line x1="40" y1={y} x2={months.length * 60} y2={y} stroke="#e5e7eb" strokeWidth="1" strokeDasharray="4,4" />
                    <text x="35" y={y + 4} textAnchor="end" fill="#9ca3af" fontSize="11" fontFamily="system-ui">
                      {fmtNum(val)}
                    </text>
                  </g>
                )
              })}
              <line x1="40" y1="240" x2={months.length * 60} y2="240" stroke="#d1d5db" strokeWidth="2" />

              {months.map((m, i) => {
                const val = m.transactions || m.transacciones || m.total || 0
                const barH = maxVal > 0 ? (val / maxVal) * 200 : 0
                const x = 50 + i * 60
                const barW = 36
                return (
                  <g key={i}>
                    <defs>
                      <linearGradient id={`barGrad${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#fb923c" />
                      </linearGradient>
                    </defs>
                    <rect
                      x={x} y={240 - barH} width={barW} height={barH}
                      rx="4" ry="4" fill={`url(#barGrad${i})`}
                      opacity="0.9"
                    >
                      <title>{`${m.month || m.mes || ''}: ${fmtNum(val)}`}</title>
                    </rect>
                    <text x={x + barW / 2} y={240 - barH - 8} textAnchor="middle" fill="#374151" fontSize="11" fontWeight="600" fontFamily="system-ui">
                      {fmtNum(val)}
                    </text>
                    <text x={x + barW / 2} y={256} textAnchor="middle" fill="#6b7280" fontSize="10" fontFamily="system-ui">
                      {m.month || m.mes || `M${i + 1}`}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: '#9ca3af', padding: '40px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '48px' }}>bar_chart</span>
            <p>Sin datos de crecimiento disponibles</p>
          </div>
        )}

        {months.length > 0 && (
          <div className="dash-table-wrapper" style={{ marginTop: '20px' }}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Mes</th>
                  <th style={{ textAlign: 'right' }}>Transacciones</th>
                  <th style={{ textAlign: 'right' }}>Monto</th>
                  <th style={{ textAlign: 'right' }}>Variación</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m, i) => {
                  const prev = i > 0 ? (months[i - 1].transactions || months[i - 1].transacciones || months[i - 1].total || 0) : 0
                  const curr = m.transactions || m.transacciones || m.total || 0
                  const variation = prev > 0 ? ((curr - prev) / prev) * 100 : 0
                  return (
                    <tr key={i}>
                      <td style={{ fontWeight: 500 }}>{m.month || m.mes || `Mes ${i + 1}`}</td>
                      <td style={{ textAlign: 'right' }}>{fmtNum(curr)}</td>
                      <td style={{ textAlign: 'right' }}>{fmtMoney(m.amount || m.monto || 0)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{
                          color: variation >= 0 ? '#10b981' : '#ef4444',
                          fontWeight: 600, fontSize: '13px',
                          display: 'inline-flex', alignItems: 'center', gap: '2px'
                        }}>
                          <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
                            {variation >= 0 ? 'trending_up' : 'trending_down'}
                          </span>
                          {variation >= 0 ? '+' : ''}{variation.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function ComparativaReporte({ comparison }) {
  const list = Array.isArray(comparison) ? comparison : comparison?.companies || comparison?.empresas || []

  return (
    <div>
      <div className="dash-card" style={{ padding: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="material-symbols-outlined" style={{ color: '#3b82f6' }}>compare_arrows</span>
          Comparativa entre Empresas
        </h3>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empresa</th>
                <th style={{ textAlign: 'right' }}>Empleados</th>
                <th style={{ textAlign: 'right' }}>Transacciones</th>
                <th style={{ textAlign: 'right' }}>Monto Total</th>
                <th style={{ textAlign: 'right' }}>Comisiones</th>
                <th style={{ textAlign: 'right' }}>Adopción</th>
                <th>Ranking</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c, i) => {
                const adoption = c.adoption || c.adopcion || c.rate || 0
                return (
                  <tr key={i}>
                    <td style={{ fontWeight: 600 }}>{c.company || c.empresa || c.name || `Empresa ${i + 1}`}</td>
                    <td style={{ textAlign: 'right' }}>{fmtNum(c.employees || c.empleados || 0)}</td>
                    <td style={{ textAlign: 'right' }}>{fmtNum(c.transactions || c.transacciones || 0)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmtMoney(c.totalAmount || c.monto_total || 0)}</td>
                    <td style={{ textAlign: 'right' }}>{fmtMoney(c.commissions || c.comisiones || 0)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span className={`status-badge ${adoption >= 70 ? 'success' : adoption >= 40 ? 'warning' : 'error'}`} style={{
                        padding: '2px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600
                      }}>
                        {fmtPct(adoption)}
                      </span>
                    </td>
                    <td>
                      <div style={{
                        width: '32px', height: '32px', borderRadius: '50%',
                        background: i === 0 ? '#f97316' : i === 1 ? '#10b981' : i === 2 ? '#3b82f6' : '#e5e7eb',
                        color: i < 3 ? '#fff' : '#6b7280',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: '14px'
                      }}>
                        {i + 1}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {list.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#9ca3af', padding: '24px' }}>Sin datos comparativos disponibles</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}