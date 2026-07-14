import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { DonutChart } from '../../components/charts/Charts'

const STATUS_LABELS = { pending: 'Pendientes', pendiente: 'Pendientes', paid: 'Pagadas', pagado: 'Pagadas', completed: 'Conciliadas', rejected: 'Rechazadas', rechazado: 'Rechazadas' }
const STATUS_COLORS = { Pendientes: '#f59e0b', Pagadas: '#16a34a', Conciliadas: '#0284c7', Rechazadas: '#dc2626' }

function DashboardViewer() {
  const { user } = useAuth()
  const companyId = user?.companyId

  const [employeeCount, setEmployeeCount] = useState(0)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!companyId) return
    setLoading(true)

    // Solo cargamos datos básicos y agregados
    Promise.all([
      api.get(`/companies/${companyId}/employees`),
      api.get(`/companies/${companyId}/transactions/summary`)
    ])
      .then(([empRes, summRes]) => {
        const empData = empRes.data
        setEmployeeCount(typeof empData === 'object' ? (empData.count ?? (Array.isArray(empData) ? empData.length : 0)) : empData)
        setSummary(summRes.data)
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }, [companyId])

  // Derivar conteos por status desde el summary de empresa
  const summaryArray = Array.isArray(summary) ? summary : (Array.isArray(summary?.summary) ? summary.summary : [])
  const byStatus = summaryArray.reduce((acc, s) => {
    acc[(s.status || '').toLowerCase()] = s
    return acc
  }, {})
  const sumCount = (...keys) => keys.reduce((t, k) => t + (byStatus[k]?.count ?? 0), 0)
  const totalRequests = summaryArray.reduce((t, s) => t + (s.count ?? 0), 0)

  // Donut de solicitudes por estado
  const statusDonut = (() => {
    const grouped = {}
    summaryArray.forEach(s => {
      const label = STATUS_LABELS[(s.status || '').toLowerCase()] || (s.status || 'Otros')
      grouped[label] = (grouped[label] || 0) + (s.count ?? 0)
    })
    return Object.entries(grouped).map(([label, value]) => ({ label, value, color: STATUS_COLORS[label] || '#fb923c' }))
  })()

  const activeCount = employeeCount
  const pendingCount = sumCount('pending', 'pendiente')
  const completedCount = sumCount('paid', 'pagado', 'completed')

  return (
    <div>
      {/* Badge visible de solo lectura */}
      <div style={{ background: 'linear-gradient(135deg, #fee2e2, #fecaca)', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="material-symbols-outlined" style={{ color: '#dc2626', fontSize: 20 }}>visibility</span>
        <div>
          <strong style={{ color: '#dc2626', fontSize: '0.9rem' }}>Modo Solo Lectura</strong>
          <p style={{ margin: 0, color: '#991b1b', fontSize: '0.82rem' }}>Tu rol permite visualizar datos agregados sin acceso a información sensible.</p>
        </div>
      </div>

      <div className="dash-page-header">
        <div>
          <h1>Resumen General</h1>
          <p className="dash-page-sub">Vista consolidada de la actividad</p>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: 10 }}>hourglass_empty</span>
          Cargando datos...
        </div>
      ) : (
        <>
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="kpi-card">
              <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
                <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>groups</span>
              </div>
              <div className="kpi-info">
                <span className="kpi-value">{activeCount}</span>
                <span className="kpi-label">Empleados activos</span>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
                <span className="material-symbols-outlined" style={{ color: '#d97706' }}>pending_actions</span>
              </div>
              <div className="kpi-info">
                <span className="kpi-value">{pendingCount}</span>
                <span className="kpi-label">Solicitudes pendientes</span>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
                <span className="material-symbols-outlined" style={{ color: '#059669' }}>check_circle</span>
              </div>
              <div className="kpi-info">
                <span className="kpi-value">{completedCount}</span>
                <span className="kpi-label">Solicitudes completadas</span>
              </div>
            </div>
          </div>

          <div className="dash-two-col">
            <div className="dash-card">
              <div className="dash-card-header">
                <h2>Distribución de solicitudes</h2>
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
                <h2>Información de acceso</h2>
              </div>
              <div style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ background: '#fef3c7', padding: '1rem', borderRadius: 8, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span className="material-symbols-outlined" style={{ color: '#d97706', fontSize: 20 }}>info</span>
                    <div>
                      <strong style={{ color: '#92400e', fontSize: '0.85rem', display: 'block', marginBottom: 4 }}>Acceso limitado</strong>
                      <p style={{ margin: 0, color: '#78350f', fontSize: '0.8rem', lineHeight: 1.4 }}>
                        Como visualizador, puedes ver estadísticas generales pero no acceder a detalles de empleados, montos específicos ni realizar modificaciones.
                      </p>
                    </div>
                  </div>
                  <div style={{ background: '#dbeafe', padding: '1rem', borderRadius: 8, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span className="material-symbols-outlined" style={{ color: '#2563eb', fontSize: 20 }}>shield</span>
                    <div>
                      <strong style={{ color: '#1e3a8a', fontSize: '0.85rem', display: 'block', marginBottom: 4 }}>Privacidad protegida</strong>
                      <p style={{ margin: 0, color: '#1e40af', fontSize: '0.8rem', lineHeight: 1.4 }}>
                        La información sensible como salarios, montos de transacciones y datos personales están ocultos para tu rol.
                      </p>
                    </div>
                  </div>
                  <div style={{ background: '#dcfce7', padding: '1rem', borderRadius: 8, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span className="material-symbols-outlined" style={{ color: '#16a34a', fontSize: 20 }}>contact_support</span>
                    <div>
                      <strong style={{ color: '#14532d', fontSize: '0.85rem', display: 'block', marginBottom: 4 }}>¿Necesitas más acceso?</strong>
                      <p style={{ margin: 0, color: '#166534', fontSize: '0.8rem', lineHeight: 1.4 }}>
                        Contacta al administrador de tu empresa para solicitar permisos adicionales.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="dash-card">
            <div className="dash-card-header">
              <h2>Acciones disponibles</h2>
            </div>
            <div className="quick-actions">
              <div style={{ opacity: 0.5, pointerEvents: 'none' }}>
                <div className="qa-btn">
                  <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #e5e7eb, #d1d5db)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#6b7280' }}>person_add</span>
                  </span>
                  <span className="qa-label">Nuevo empleado</span>
                  <span style={{ fontSize: '0.7rem', color: '#9ca3af' }}>(Sin acceso)</span>
                </div>
              </div>
              <div style={{ opacity: 0.5, pointerEvents: 'none' }}>
                <div className="qa-btn">
                  <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #e5e7eb, #d1d5db)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#6b7280' }}>payments</span>
                  </span>
                  <span className="qa-label">Revisar solicitudes</span>
                  <span style={{ fontSize: '0.7rem', color: '#9ca3af' }}>(Sin acceso)</span>
                </div>
              </div>
              <button className="qa-btn" onClick={() => window.location.href = '/panel/reportes'}>
                <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
                  <span className="material-symbols-outlined" style={{ color: '#7c3aed' }}>description</span>
                </span>
                <span className="qa-label">Ver reportes</span>
              </button>
              <button className="qa-btn" onClick={() => window.location.href = '/panel/soporte'}>
                <span className="qa-icon" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
                  <span className="material-symbols-outlined" style={{ color: '#d97706' }}>support_agent</span>
                </span>
                <span className="qa-label">Soporte</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default DashboardViewer
