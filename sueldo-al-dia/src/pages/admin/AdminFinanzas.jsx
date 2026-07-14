import { useState, useEffect } from 'react'
import api from '../../services/api'
import { StatCard } from '../../components/charts/StatCard'
import { BarChart, DonutChart, ProgressBar } from '../../components/charts/Charts'

const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem' }
const card = { background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem', boxShadow: '0 1px 3px rgba(249,115,22,0.06)' }
const cardTitle = { display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }
const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function AdminFinanzas() {
  const [ana, setAna] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/analytics')
      .then(res => setAna(res.data))
      .catch(err => setError(err.response?.data?.error || 'No se pudieron cargar las finanzas'))
      .finally(() => setLoading(false))
  }, [])

  const monthly = ana?.monthly || []
  const totals = ana?.totals || {}
  const funds = ana?.fundTotals || {}
  const commPct = ana?.commissionPct ?? 1

  // Proyección simple: comisiones promedio de meses con actividad × 12
  const activeMonths = monthly.filter(m => m.commissions > 0)
  const avgMonthlyComm = activeMonths.length ? activeMonths.reduce((s, m) => s + m.commissions, 0) / activeMonths.length : 0
  const projectedYear = avgMonthlyComm * 12

  const fundDonut = [
    { label: 'Disponible', value: Number(funds.available || 0), color: '#16a34a' },
    { label: 'Comprometido', value: Number(funds.committed || 0), color: '#f59e0b' },
  ]

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Ingresos y Finanzas</h1>
          <p className="dash-page-sub">Salud financiera de la plataforma y proyecciones</p>
        </div>
      </div>

      {error && <div style={errorBanner}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 16 }}>
        <StatCard icon="savings" label="Ingresos totales (comisiones)" loading={loading}
          value={fmtMoney(totals.commissions)} spark={monthly.map(m => m.commissions)} accent="#16a34a" />
        <StatCard icon="payments" label="Volumen de adelantos" loading={loading}
          value={fmtMoney(totals.advances)} spark={monthly.map(m => m.advances)} accent="#f97316" />
        <StatCard icon="receipt" label="Ticket promedio" loading={loading}
          value={fmtMoney(totals.avgTransaction)} sub={`${totals.paidCount ?? 0} transacciones pagadas`} accent="#ea580c" />
        <StatCard icon="trending_up" label="Proyección anual estimada" loading={loading}
          value={fmtMoney(projectedYear)} sub={`Basado en ${activeMonths.length} mes(es) activos`} accent="#16a34a" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>show_chart</span>Ingresos por comisiones (últimos 6 meses)</h2>
          <BarChart data={monthly} keys={['commissions']} labels={{ commissions: 'Comisiones' }} height={220} formatValue={fmtMoney} />
        </div>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>account_balance</span>Fondos de garantía</h2>
          <DonutChart data={fundDonut} centerValue={fmtMoney(funds.balance)} centerLabel="Balance total" size={150} />
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 5 }}>
              <span style={{ color: '#9a3412' }}>Utilización del fondo</span>
              <span style={{ color: '#431407', fontWeight: 700 }}>{funds.balance > 0 ? Math.round((funds.committed / funds.balance) * 100) : 0}%</span>
            </div>
            <ProgressBar value={funds.committed} max={funds.balance || 1} color="#f59e0b" />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>volume_up</span>Volumen mensual</h2>
          <BarChart data={monthly} keys={['advances']} labels={{ advances: 'Adelantos' }} height={160} formatValue={fmtMoney} />
        </div>
        <div style={card}>
          <h2 style={cardTitle}><span className="material-symbols-outlined" style={{ color: '#f97316' }}>calculate</span>Modelo de comisión</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Row label="Comisión porcentual configurada" value={`${commPct}%`} />
            <Row label="Comisión promedio por transacción" value={fmtMoney(totals.paidCount ? totals.commissions / totals.paidCount : 0)} />
            <Row label="Transacciones facturadas" value={totals.paidCount ?? 0} />
            <Row label="Margen bruto acumulado" value={fmtMoney(totals.commissions)} good />
          </div>
          <p style={{ fontSize: '0.78rem', color: '#c2410c', marginTop: 14, lineHeight: 1.5 }}>
            El ingreso de la plataforma proviene de una comisión fija por cada adelanto procesado. A mayor volumen de empresas y empleados activos, mayor es el ingreso recurrente.
          </p>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, good }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid #fff7ed' }}>
      <span style={{ fontSize: '0.85rem', color: '#9a3412' }}>{label}</span>
      <span style={{ fontSize: '1rem', fontWeight: 800, color: good ? '#16a34a' : '#431407' }}>{value}</span>
    </div>
  )
}

export default AdminFinanzas
