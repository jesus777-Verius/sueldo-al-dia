import { useState, useEffect } from 'react'
import api from '../../services/api'
import SecurityPanel from '../../components/SecurityPanel'
import { DonutChart, ProgressBar } from '../../components/charts/Charts'
import ConfirmDialog from '../../components/ConfirmDialog'
import { LineChart, BarChart, StackedAreaChart } from '../../components/TrendCharts'

const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }
const successBanner = { background: '#f0fdf4', color: '#16a34a', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }

function OperadorHome() {
  const [stats, setStats] = useState({ pendingCount: 0, processedToday: 0, totalAmountToday: 0, activeIncidents: 0 })
  const [pendingTransactions, setPendingTransactions] = useState([])
  const [recentTransactions, setRecentTransactions] = useState([])
  const [trendData, setTrendData] = useState(null)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [showSecurity, setShowSecurity] = useState(false)
  
  // Estados para el modal de confirmación
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    type: 'pay', // 'pay', 'reject'
    transaction: null,
    loading: false
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [pendingRes, statsRes, allTransactionsRes] = await Promise.all([
          api.get('/transactions/pending'),
          api.get('/transactions/statistics'),
          api.get('/transactions') // Obtener todas las transacciones para calcular tendencias
        ])
        
        const pending = Array.isArray(pendingRes.data) ? pendingRes.data : (pendingRes.data?.data || [])
        setPendingTransactions(Array.isArray(pending) ? pending : [])
        
        const s = statsRes.data?.data || statsRes.data || {}
        setStats({
          pendingCount: s.pendingCount ?? (Array.isArray(pending) ? pending.length : 0),
          processedToday: s.processedToday ?? 0,
          totalAmountToday: s.totalAmountToday ?? 0,
          activeIncidents: s.activeIncidents ?? 0,
        })
        
        const recent = s.recentTransactions || []
        setRecentTransactions(Array.isArray(recent) ? recent : [])
        
        // Procesar datos de tendencias
        const allTrans = Array.isArray(allTransactionsRes.data) ? allTransactionsRes.data : (allTransactionsRes.data?.data || [])
        processTrendData(allTrans)
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudieron cargar los datos del panel')
      }
    }
    fetchData()
  }, [])

  // Procesa las transacciones para generar datos de tendencias de los últimos 7 días
  const processTrendData = (transactions) => {
    const today = new Date()
    const last7Days = []
    
    // Generar los últimos 7 días
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      last7Days.push({
        date: date.toISOString().split('T')[0],
        label: date.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
        solicitudes: 0,
        aprobadas: 0,
        rechazadas: 0,
        monto: 0
      })
    }
    
    // Contar transacciones por día
    transactions.forEach(t => {
      const transDate = new Date(t.createdAt || t.date).toISOString().split('T')[0]
      const dayData = last7Days.find(d => d.date === transDate)
      
      if (dayData) {
        dayData.solicitudes++
        if (t.status === 'paid') {
          dayData.aprobadas++
          dayData.monto += Number(t.amountSent || t.amountRequested || 0)
        } else if (t.status === 'rejected') {
          dayData.rechazadas++
        }
      }
    })
    
    // Calcular tasa de aprobación
    last7Days.forEach(day => {
      const total = day.aprobadas + day.rechazadas
      day.tasaAprobacion = total > 0 ? Math.round((day.aprobadas / total) * 100) : 0
    })
    
    setTrendData(last7Days)
  }

  const fmt = (v) => {
    const n = Number(v)
    if (n >= 1000) return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
    return '$' + n.toFixed(2)
  }

  // Abre el modal de confirmación para pagar
  const handlePay = (transaction) => {
    setConfirmDialog({
      isOpen: true,
      type: 'pay',
      transaction,
      loading: false
    })
  }

  // Abre el modal de confirmación para rechazar
  const handleReject = (transaction) => {
    setConfirmDialog({
      isOpen: true,
      type: 'reject',
      transaction,
      loading: false
    })
  }

  // Confirma el pago
  const confirmPay = async () => {
    setConfirmDialog(prev => ({ ...prev, loading: true }))
    setError('')
    setFeedback('')
    
    try {
      await api.patch(`/transactions/${confirmDialog.transaction.id}/pay`)
      setPendingTransactions((prev) => prev.filter((t) => t.id !== confirmDialog.transaction.id))
      setStats((s) => ({ ...s, pendingCount: Math.max(0, (s.pendingCount || 0) - 1), processedToday: (s.processedToday || 0) + 1 }))
      setFeedback('Adelanto pagado correctamente')
      setConfirmDialog({ isOpen: false, type: 'pay', transaction: null, loading: false })
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo procesar el pago')
      setConfirmDialog(prev => ({ ...prev, loading: false }))
    }
  }

  // Confirma el rechazo
  const confirmReject = async () => {
    setConfirmDialog(prev => ({ ...prev, loading: true }))
    setError('')
    setFeedback('')
    
    try {
      await api.patch(`/transactions/${confirmDialog.transaction.id}/reject`)
      setPendingTransactions((prev) => prev.filter((t) => t.id !== confirmDialog.transaction.id))
      setStats((s) => ({ ...s, pendingCount: Math.max(0, (s.pendingCount || 0) - 1), processedToday: (s.processedToday || 0) + 1 }))
      setFeedback('Solicitud rechazada')
      setConfirmDialog({ isOpen: false, type: 'reject', transaction: null, loading: false })
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo rechazar la solicitud')
      setConfirmDialog(prev => ({ ...prev, loading: false }))
    }
  }

  // Cierra el modal
  const closeConfirmDialog = () => {
    if (!confirmDialog.loading) {
      setConfirmDialog({ isOpen: false, type: 'pay', transaction: null, loading: false })
    }
  }

  return (
    <div>
      <div className="dash-page-header">
        <h1>Panel del Operador</h1>
        <p className="dash-page-sub">Gestiona las solicitudes de adelanto y la operación diaria</p>
      </div>

      {error && <div style={errorBanner}>{error}</div>}
      {feedback && <div style={successBanner}>{feedback}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon bg-orange"><span className="material-symbols-outlined" style={{ color: '#f97316' }}>inbox</span></div>
          <div className="kpi-info">
            <span className="kpi-value">{stats.pendingCount}</span>
            <span className="kpi-label">Solicitudes pendientes</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-green"><span className="material-symbols-outlined" style={{ color: '#f97316' }}>task_alt</span></div>
          <div className="kpi-info">
            <span className="kpi-value">{stats.processedToday}</span>
            <span className="kpi-label">Procesadas hoy</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-blue"><span className="material-symbols-outlined" style={{ color: '#f97316' }}>payments</span></div>
          <div className="kpi-info">
            <span className="kpi-value">{fmt(stats.totalAmountToday)}</span>
            <span className="kpi-label">Monto total hoy</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-purple"><span className="material-symbols-outlined" style={{ color: '#f97316' }}>warning</span></div>
          <div className="kpi-info">
            <span className="kpi-value">{stats.activeIncidents}</span>
            <span className="kpi-label">Incidencias activas</span>
          </div>
        </div>
      </div>

      {/* Resumen visual del día */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
        <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }}>
            <span className="material-symbols-outlined" style={{ color: '#f97316' }}>donut_large</span>Carga de trabajo
          </h2>
          <DonutChart
            data={[
              { label: 'Pendientes', value: stats.pendingCount || 0, color: '#f59e0b' },
              { label: 'Procesadas hoy', value: stats.processedToday || 0, color: '#16a34a' },
            ]}
            centerValue={(stats.pendingCount || 0) + (stats.processedToday || 0)}
            centerLabel="Total del día"
            size={150}
          />
        </div>
        <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }}>
            <span className="material-symbols-outlined" style={{ color: '#f97316' }}>speed</span>Progreso del día
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 6 }}>
                <span style={{ color: '#9a3412' }}>Solicitudes resueltas</span>
                <span style={{ color: '#431407', fontWeight: 700 }}>{stats.processedToday || 0} de {(stats.pendingCount || 0) + (stats.processedToday || 0)}</span>
              </div>
              <ProgressBar value={stats.processedToday || 0} max={Math.max((stats.pendingCount || 0) + (stats.processedToday || 0), 1)} color="#16a34a" />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1, background: '#fff7ed', borderRadius: 12, padding: '0.85rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f97316' }}>{fmt(stats.totalAmountToday)}</div>
                <div style={{ fontSize: '0.74rem', color: '#9a3412' }}>Desembolsado hoy</div>
              </div>
              <div style={{ flex: 1, background: '#fff7ed', borderRadius: 12, padding: '0.85rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f97316' }}>{stats.pendingCount || 0}</div>
                <div style={{ fontSize: '0.74rem', color: '#9a3412' }}>Por revisar</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gráficos de tendencias (últimos 7 días) */}
      {trendData && trendData.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 16, marginBottom: 16 }}>
          {/* Gráfico 1: Solicitudes por día (área apilada) */}
          <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }}>
              <span className="material-symbols-outlined" style={{ color: '#f97316' }}>trending_up</span>
              Solicitudes procesadas (últimos 7 días)
            </h2>
            <StackedAreaChart
              data={trendData}
              width={500}
              height={220}
              series={[
                { key: 'aprobadas', label: 'Aprobadas', color: '#16a34a' },
                { key: 'rechazadas', label: 'Rechazadas', color: '#dc2626' }
              ]}
            />
          </div>

          {/* Gráfico 2: Montos procesados (barras) */}
          <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }}>
              <span className="material-symbols-outlined" style={{ color: '#f97316' }}>bar_chart</span>
              Montos pagados (últimos 7 días)
            </h2>
            <BarChart
              data={trendData.map(d => ({ label: d.label, value: d.monto }))}
              width={500}
              height={220}
              color="#f97316"
            />
          </div>

          {/* Gráfico 3: Tasa de aprobación (línea) */}
          <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 16, padding: '1.25rem' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 1rem', fontSize: '1.05rem', color: '#431407' }}>
              <span className="material-symbols-outlined" style={{ color: '#f97316' }}>show_chart</span>
              Tasa de aprobación (últimos 7 días)
            </h2>
            <LineChart
              data={trendData.map(d => ({ label: d.label, value: d.tasaAprobacion }))}
              width={500}
              height={220}
              color="#3b82f6"
              showPercentage={true}
            />
          </div>
        </div>
      )}

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Solicitudes Pendientes de Revisión</h2>
          <span className="dash-card-badge">{pendingTransactions.length} pendientes</span>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Empresa</th>
                <th>Monto solicitado</th>
                <th>Días trabajados</th>
                <th>Recibe</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {pendingTransactions.map((t, i) => (
                <tr key={t.id || i}>
                  <td><span className="emp-name">{t.Employee?.name || t.employee?.name || t.empleado || '—'}</span></td>
                  <td>{t.Company?.businessName || t.Company?.commercialName || t.company?.name || t.empresa || '—'}</td>
                  <td>${Number(t.amountRequested ?? t.amount ?? t.monto ?? 0).toFixed(2)}</td>
                  <td>{t.Employee?.daysWorked ?? t.daysWorked ?? '—'}</td>
                  <td>${Number(t.amountSent ?? 0).toFixed(2)}</td>
                  <td>
                    <div className="action-btns">
                      <button className="btn btn-sm btn-primary" onClick={() => handlePay(t)}>Pagar</button>
                      <button className="btn btn-sm btn-outline" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => handleReject(t)}>Rechazar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Últimas operaciones realizadas</h2>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr><th>Hora</th><th>Empleado</th><th>Empresa</th><th>Monto</th><th>Método</th><th>Estado</th></tr>
            </thead>
            <tbody>
              {recentTransactions.map((t, i) => (
                <tr key={t.id || i}>
                  <td>{t.time || t.hora || '—'}</td>
                  <td><span className="emp-name">{(typeof t.employee === 'object' ? t.employee?.name : t.employee) || t.empleado || '—'}</span></td>
                  <td>{(typeof t.company === 'object' ? t.company?.name : t.company) || t.empresa || '—'}</td>
                  <td>${Number(t.amount || t.monto || 0).toFixed(2)}</td>
                  <td>{t.method || t.metodo || '—'}</td>
                  <td><span className={`status-badge ${(t.status === 'Pagado' || t.estado === 'Pagado') ? 'success' : (t.status === 'Rechazado' || t.estado === 'Rechazado') ? 'error' : 'warning'}`}>{t.status || t.estado || '—'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Seguridad de la cuenta del operador */}
      <div className="dash-card" style={{ marginTop: '1.25rem' }}>
        <div className="dash-card-header" style={{ cursor: 'pointer' }} onClick={() => setShowSecurity(s => !s)}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ color: '#f97316' }}>shield</span>
            Mi seguridad
          </h2>
          <button className="btn btn-sm btn-outline" type="button">
            {showSecurity ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
        {showSecurity && <SecurityPanel />}
      </div>

      {/* Modal de confirmación para pago */}
      {confirmDialog.type === 'pay' && confirmDialog.transaction && (
        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          onClose={closeConfirmDialog}
          onConfirm={confirmPay}
          type="warning"
          title="Confirmar pago de adelanto"
          message="¿Estás seguro de que deseas aprobar y procesar este adelanto salarial?"
          confirmText="Sí, pagar ahora"
          cancelText="Cancelar"
          loading={confirmDialog.loading}
          details={
            <>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Empleado:</span>
                <span className="confirm-dialog-details-value">
                  {confirmDialog.transaction.Employee?.name || confirmDialog.transaction.employee?.name || confirmDialog.transaction.empleado || '—'}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Empresa:</span>
                <span className="confirm-dialog-details-value">
                  {confirmDialog.transaction.Company?.businessName || confirmDialog.transaction.Company?.commercialName || '—'}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Monto solicitado:</span>
                <span className="confirm-dialog-details-value" style={{ color: '#f97316' }}>
                  ${Number(confirmDialog.transaction.amountRequested || confirmDialog.transaction.amount || 0).toFixed(2)}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Monto a enviar:</span>
                <span className="confirm-dialog-details-value" style={{ color: '#16a34a', fontWeight: 700 }}>
                  ${Number(confirmDialog.transaction.amountSent || 0).toFixed(2)}
                </span>
              </div>
            </>
          }
        />
      )}

      {/* Modal de confirmación para rechazo */}
      {confirmDialog.type === 'reject' && confirmDialog.transaction && (
        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          onClose={closeConfirmDialog}
          onConfirm={confirmReject}
          type="danger"
          title="Confirmar rechazo"
          message="¿Estás seguro de que deseas rechazar esta solicitud de adelanto?"
          confirmText="Sí, rechazar"
          cancelText="Cancelar"
          loading={confirmDialog.loading}
          details={
            <>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Empleado:</span>
                <span className="confirm-dialog-details-value">
                  {confirmDialog.transaction.Employee?.name || confirmDialog.transaction.employee?.name || confirmDialog.transaction.empleado || '—'}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Monto:</span>
                <span className="confirm-dialog-details-value">
                  ${Number(confirmDialog.transaction.amountRequested || confirmDialog.transaction.amount || 0).toFixed(2)}
                </span>
              </div>
            </>
          }
        />
      )}
    </div>
  )
}

export default OperadorHome
