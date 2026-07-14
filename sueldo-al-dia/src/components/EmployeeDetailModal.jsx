import { useState, useEffect } from 'react'
import api from '../services/api'
import './EmployeeDetailModal.css'

function EmployeeDetailModal({ isOpen, onClose, employeeId, employeeName }) {
  const [loading, setLoading] = useState(true)
  const [employee, setEmployee] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [stats, setStats] = useState({
    totalRequested: 0,
    totalApproved: 0,
    totalRejected: 0,
    approvalRate: 0,
    averageAmount: 0,
  })

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      loadEmployeeData()
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, employeeId])

  const loadEmployeeData = async () => {
    if (!employeeId) return
    
    setLoading(true)
    try {
      // Cargar transacciones del empleado
      const res = await api.get('/transactions', {
        params: { employeeId }
      })
      
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || [])
      const employeeTxs = data.filter(t => t.employeeId === employeeId)
      
      setTransactions(employeeTxs)
      
      // Si hay transacciones, extraer info del empleado
      if (employeeTxs.length > 0 && employeeTxs[0].Employee) {
        setEmployee(employeeTxs[0].Employee)
      }
      
      // Calcular estadísticas
      const approved = employeeTxs.filter(t => t.status === 'paid')
      const rejected = employeeTxs.filter(t => t.status === 'rejected')
      const totalAmount = approved.reduce((sum, t) => sum + Number(t.amountRequested || 0), 0)
      
      setStats({
        totalRequested: employeeTxs.length,
        totalApproved: approved.length,
        totalRejected: rejected.length,
        approvalRate: employeeTxs.length > 0 ? ((approved.length / employeeTxs.length) * 100).toFixed(1) : 0,
        averageAmount: approved.length > 0 ? (totalAmount / approved.length).toFixed(2) : 0,
      })
      
    } catch (err) {
      console.error('Error cargando datos del empleado:', err)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return '—'
    const date = new Date(dateString)
    return date.toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const getStatusBadge = (status) => {
    const statusMap = {
      paid: { label: 'Pagado', class: 'paid' },
      rejected: { label: 'Rechazado', class: 'rejected' },
      pending: { label: 'Pendiente', class: 'pending' },
    }
    const s = statusMap[status] || { label: status, class: 'pending' }
    return <span className={`employee-status-badge ${s.class}`}>{s.label}</span>
  }

  return (
    <div className="employee-detail-modal-overlay" onClick={handleBackdropClick}>
      <div className="employee-detail-modal">
        <div className="employee-detail-header">
          <div className="employee-detail-header-content">
            <h2>
              <span className="material-symbols-outlined">person</span>
              {employeeName || 'Empleado'}
            </h2>
            {employee && (
              <div className="employee-detail-header-info">
                <div className="employee-detail-header-info-item">
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>badge</span>
                  {employee.ci || '—'}
                </div>
                <div className="employee-detail-header-info-item">
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>phone</span>
                  {employee.phone || '—'}
                </div>
                <div className="employee-detail-header-info-item">
                  <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>email</span>
                  {employee.email || '—'}
                </div>
              </div>
            )}
          </div>
          <button className="employee-detail-close" onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="employee-detail-body">
          {loading ? (
            <div className="employee-empty-state">
              <div>Cargando información...</div>
            </div>
          ) : (
            <>
              {/* Estadísticas */}
              <div className="employee-detail-section">
                <h3 className="employee-detail-section-title">
                  <span className="material-symbols-outlined">analytics</span>
                  Estadísticas de Adelantos
                </h3>
                <div className="employee-stats-grid">
                  <div className="employee-stat-card">
                    <div className="employee-stat-label">Total Solicitados</div>
                    <div className="employee-stat-value">{stats.totalRequested}</div>
                  </div>
                  <div className="employee-stat-card">
                    <div className="employee-stat-label">Aprobados</div>
                    <div className="employee-stat-value success">{stats.totalApproved}</div>
                  </div>
                  <div className="employee-stat-card">
                    <div className="employee-stat-label">Rechazados</div>
                    <div className="employee-stat-value danger">{stats.totalRejected}</div>
                  </div>
                  <div className="employee-stat-card">
                    <div className="employee-stat-label">Tasa de Aprobación</div>
                    <div className={`employee-stat-value ${stats.approvalRate >= 80 ? 'success' : stats.approvalRate >= 50 ? 'warning' : 'danger'}`}>
                      {stats.approvalRate}%
                    </div>
                  </div>
                  <div className="employee-stat-card">
                    <div className="employee-stat-label">Monto Promedio</div>
                    <div className="employee-stat-value">${stats.averageAmount}</div>
                  </div>
                </div>
              </div>

              {/* Información Laboral */}
              {employee && (
                <div className="employee-detail-section">
                  <h3 className="employee-detail-section-title">
                    <span className="material-symbols-outlined">work</span>
                    Información Laboral
                  </h3>
                  <div className="employee-info-grid">
                    <div className="employee-info-item">
                      <span className="employee-info-label">Salario Quincenal:</span>
                      <span className="employee-info-value">${Number(employee.salary || 0).toFixed(2)}</span>
                    </div>
                    <div className="employee-info-item">
                      <span className="employee-info-label">Días Trabajados:</span>
                      <span className="employee-info-value">{employee.daysWorked || 0} días</span>
                    </div>
                    <div className="employee-info-item">
                      <span className="employee-info-label">Límite de Adelanto:</span>
                      <span className="employee-info-value">{employee.limitPct || 40}%</span>
                    </div>
                    <div className="employee-info-item">
                      <span className="employee-info-label">Estado:</span>
                      <span className="employee-info-value">{employee.active ? '✅ Activo' : '❌ Inactivo'}</span>
                    </div>
                    {employee.hireDate && (
                      <div className="employee-info-item">
                        <span className="employee-info-label">Fecha de Ingreso:</span>
                        <span className="employee-info-value">{formatDate(employee.hireDate)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Datos de Pago */}
              {employee && employee.paymentMethodType && (
                <div className="employee-detail-section">
                  <h3 className="employee-detail-section-title">
                    <span className="material-symbols-outlined">account_balance</span>
                    Datos de Pago
                  </h3>
                  <div className="employee-info-grid">
                    <div className="employee-info-item">
                      <span className="employee-info-label">Método:</span>
                      <span className="employee-info-value">{employee.paymentMethodType}</span>
                    </div>
                    {employee.paymentBank && (
                      <div className="employee-info-item">
                        <span className="employee-info-label">Banco:</span>
                        <span className="employee-info-value">{employee.paymentBank}</span>
                      </div>
                    )}
                    {employee.paymentAccountNumber && (
                      <div className="employee-info-item">
                        <span className="employee-info-label">Cuenta:</span>
                        <span className="employee-info-value">{employee.paymentAccountNumber}</span>
                      </div>
                    )}
                    {employee.paymentPhone && (
                      <div className="employee-info-item">
                        <span className="employee-info-label">Teléfono:</span>
                        <span className="employee-info-value">{employee.paymentPhone}</span>
                      </div>
                    )}
                    {employee.paymentHolderId && (
                      <div className="employee-info-item">
                        <span className="employee-info-label">Cédula Titular:</span>
                        <span className="employee-info-value">{employee.paymentHolderId}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Historial de Transacciones */}
              <div className="employee-detail-section">
                <h3 className="employee-detail-section-title">
                  <span className="material-symbols-outlined">history</span>
                  Historial de Adelantos
                </h3>
                {transactions.length === 0 ? (
                  <div className="employee-empty-state">
                    <span className="material-symbols-outlined">inbox</span>
                    <div>No hay transacciones registradas</div>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="employee-history-table">
                      <thead>
                        <tr>
                          <th>Fecha</th>
                          <th>Monto</th>
                          <th>Comisión</th>
                          <th>Recibido</th>
                          <th>Método</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((t, i) => (
                          <tr key={t.id || i}>
                            <td>{formatDate(t.date || t.createdAt)}</td>
                            <td><strong>${Number(t.amountRequested || 0).toFixed(2)}</strong></td>
                            <td>${Number(t.commission || 0).toFixed(2)}</td>
                            <td>${Number(t.amountSent || 0).toFixed(2)}</td>
                            <td>{t.method || '—'}</td>
                            <td>{getStatusBadge(t.status)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default EmployeeDetailModal
