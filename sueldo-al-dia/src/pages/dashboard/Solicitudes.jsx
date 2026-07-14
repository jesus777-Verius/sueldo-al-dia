import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

function formatCurrency(value) {
  const num = parseFloat(value)
  return isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`
}

function Solicitudes() {
  const { user } = useAuth()
  const companyId = user?.companyId
  const userRole = user?.role

  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending') // 'pending', 'paid', 'rejected', 'all'
  const [selectedTx, setSelectedTx] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')

  useEffect(() => {
    loadTransactions()
  }, [companyId, filter])

  const loadTransactions = async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const res = await api.get(`/companies/${companyId}/transactions`)
      const data = Array.isArray(res.data) ? res.data : (res.data.data || [])
      setTransactions(data)
    } catch (err) {
      console.error('Error cargando solicitudes:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (txId) => {
    setActionLoading(true)
    setActionError('')
    setActionSuccess('')
    try {
      await api.patch(`/transactions/${txId}/pay`)
      setActionSuccess('✅ Solicitud aprobada y pagada correctamente')
      loadTransactions()
      setTimeout(() => {
        setSelectedTx(null)
        setActionSuccess('')
      }, 2000)
    } catch (err) {
      setActionError(err.response?.data?.error || 'Error al aprobar la solicitud')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async (txId) => {
    if (!rejectionReason || rejectionReason.trim().length < 10) {
      setActionError('El motivo de rechazo debe tener al menos 10 caracteres')
      return
    }
    
    setActionLoading(true)
    setActionError('')
    setActionSuccess('')
    try {
      await api.post(`/transactions/${txId}/reject`, { rejectionReason: rejectionReason.trim() })
      setActionSuccess('✅ Solicitud rechazada correctamente')
      loadTransactions()
      setTimeout(() => {
        setSelectedTx(null)
        setRejectionReason('')
        setActionSuccess('')
      }, 2000)
    } catch (err) {
      setActionError(err.response?.data?.error || 'Error al rechazar la solicitud')
    } finally {
      setActionLoading(false)
    }
  }

  const filtered = transactions.filter(tx => {
    if (filter === 'all') return true
    return tx.status === filter
  })

  const pendingCount = transactions.filter(tx => tx.status === 'pending').length
  const paidCount = transactions.filter(tx => tx.status === 'paid').length
  const rejectedCount = transactions.filter(tx => tx.status === 'rejected').length

  const statusConfig = {
    pending: { label: 'Pendiente', color: '#f59e0b', bg: '#fef3c7', icon: 'schedule' },
    paid: { label: 'Pagado', color: '#10b981', bg: '#d1fae5', icon: 'check_circle' },
    rejected: { label: 'Rechazado', color: '#ef4444', bg: '#fee2e2', icon: 'cancel' },
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 16px', width: 40, height: 40 }}></div>
          <p style={{ color: '#9a3412', fontWeight: 600 }}>Cargando solicitudes...</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Solicitudes de Adelantos</h1>
          <p className="dash-page-sub">Aprueba o rechaza las solicitudes de tus empleados</p>
        </div>
        {userRole === 'empresa_admin' && (
          <div className="dash-header-actions">
            <span className="dash-badge" style={{ background: '#f97316', color: 'white', padding: '8px 16px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18, marginRight: 6 }}>admin_panel_settings</span>
              Administrador
            </span>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
            <span className="material-symbols-outlined" style={{ color: '#f59e0b' }}>schedule</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{pendingCount}</span>
            <span className="kpi-label">Solicitudes pendientes</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#10b981' }}>check_circle</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{paidCount}</span>
            <span className="kpi-label">Aprobadas y pagadas</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fee2e2, #fecaca)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ef4444' }}>cancel</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{rejectedCount}</span>
            <span className="kpi-label">Rechazadas</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#f97316' }}>payments</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">
              {formatCurrency(filtered.filter(tx => tx.status === 'paid').reduce((sum, tx) => sum + Number(tx.amountSent || 0), 0))}
            </span>
            <span className="kpi-label">Total pagado</span>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="dash-card">
        <div className="dash-toolbar">
          <div className="filter-chips">
            <button 
              className={`filter-chip ${filter === 'pending' ? 'active' : ''}`}
              onClick={() => setFilter('pending')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>schedule</span>
              Pendientes ({pendingCount})
            </button>
            <button 
              className={`filter-chip ${filter === 'paid' ? 'active' : ''}`}
              onClick={() => setFilter('paid')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check_circle</span>
              Pagadas ({paidCount})
            </button>
            <button 
              className={`filter-chip ${filter === 'rejected' ? 'active' : ''}`}
              onClick={() => setFilter('rejected')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>cancel</span>
              Rechazadas ({rejectedCount})
            </button>
            <button 
              className={`filter-chip ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Todas ({transactions.length})
            </button>
          </div>
        </div>

        {/* Lista de solicitudes */}
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Empleado</th>
                <th>Monto solicitado</th>
                <th>Comisión</th>
                <th>A recibir</th>
                <th>Método</th>
                <th>Estado</th>
                <th style={{ width: 100 }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: 12 }}>inbox</span>
                    No hay solicitudes en esta categoría
                  </td>
                </tr>
              ) : (
                filtered.map(tx => {
                  const config = statusConfig[tx.status] || statusConfig.pending
                  return (
                    <tr key={tx.id}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{tx.date || '—'}</span>
                          <span style={{ fontSize: '0.8rem', color: '#9a3412' }}>{tx.time || ''}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{tx.Employee?.name || '—'}</span>
                          <span style={{ fontSize: '0.8rem', color: '#9a3412' }}>{tx.Employee?.ci || ''}</span>
                        </div>
                      </td>
                      <td className="td-monto">{formatCurrency(tx.amountRequested)}</td>
                      <td style={{ color: '#9a3412', fontSize: '0.85rem' }}>-{formatCurrency(tx.commission)}</td>
                      <td className="td-monto" style={{ fontWeight: 700, color: '#10b981' }}>
                        {formatCurrency(tx.amountSent)}
                      </td>
                      <td>
                        <span className="dept-badge" style={{ background: '#eff6ff', color: '#2563eb', border: '1px solid #dbeafe' }}>
                          {tx.method || 'PagoMóvil'}
                        </span>
                      </td>
                      <td>
                        <span 
                          className="status-badge"
                          style={{ 
                            background: config.bg, 
                            color: config.color,
                            border: `1.5px solid ${config.color}40`
                          }}
                        >
                          <span className="material-symbols-outlined status-icon">{config.icon}</span>
                          {config.label}
                        </span>
                      </td>
                      <td>
                        <button 
                          className="btn btn-sm btn-outline"
                          onClick={() => setSelectedTx(tx)}
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          {tx.status === 'pending' ? 'Revisar' : 'Ver detalles'}
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de detalle y acciones */}
      {selectedTx && (
        <div className="modal-overlay" onClick={() => { setSelectedTx(null); setRejectionReason(''); setActionError(''); setActionSuccess('') }}>
          <div className="modal-card modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {selectedTx.status === 'pending' ? 'Revisar solicitud' : 'Detalles de la solicitud'}
              </h3>
              <button className="modal-close" onClick={() => { setSelectedTx(null); setRejectionReason(''); setActionError(''); setActionSuccess('') }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="modal-body">
              {actionError && (
                <div className="auth-error" style={{ marginBottom: 16 }}>
                  {actionError}
                </div>
              )}
              {actionSuccess && (
                <div className="auth-success" style={{ 
                  background: '#d1fae5', 
                  color: '#065f46', 
                  padding: '12px 16px', 
                  borderRadius: 10, 
                  marginBottom: 16,
                  fontWeight: 600 
                }}>
                  {actionSuccess}
                </div>
              )}

              {/* Información del empleado */}
              <div style={{ 
                background: '#fff7ed', 
                border: '1.5px solid #ffedd5', 
                borderRadius: 12, 
                padding: 20,
                marginBottom: 20 
              }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#431407', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#f97316' }}>person</span>
                  Información del empleado
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="profile-field">
                    <label>Nombre</label>
                    <span>{selectedTx.Employee?.name || '—'}</span>
                  </div>
                  <div className="profile-field">
                    <label>Cédula</label>
                    <span>{selectedTx.Employee?.ci || '—'}</span>
                  </div>
                  <div className="profile-field">
                    <label>Teléfono</label>
                    <span>{selectedTx.Employee?.phone || 'No registrado'}</span>
                  </div>
                  <div className="profile-field">
                    <label>Días trabajados</label>
                    <span>{selectedTx.Employee?.daysWorked || 0} días</span>
                  </div>
                </div>
              </div>

              {/* Detalles de la transacción */}
              <div style={{ 
                background: '#f0fdf4', 
                border: '1.5px solid #d1fae5', 
                borderRadius: 12, 
                padding: 20,
                marginBottom: 20 
              }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#065f46', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#10b981' }}>payments</span>
                  Detalles de la transacción
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="profile-field">
                    <label>Monto solicitado</label>
                    <span className="td-monto">{formatCurrency(selectedTx.amountRequested)}</span>
                  </div>
                  <div className="profile-field">
                    <label>Comisión</label>
                    <span style={{ color: '#dc2626' }}>-{formatCurrency(selectedTx.commission)}</span>
                  </div>
                  <div className="profile-field">
                    <label>Monto a recibir</label>
                    <span className="td-monto" style={{ fontWeight: 700, color: '#10b981', fontSize: '1.1rem' }}>
                      {formatCurrency(selectedTx.amountSent)}
                    </span>
                  </div>
                  <div className="profile-field">
                    <label>Método de pago</label>
                    <span>{selectedTx.method || 'PagoMóvil'}</span>
                  </div>
                  <div className="profile-field">
                    <label>Referencia</label>
                    <span style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{selectedTx.reference || selectedTx.id?.slice(0, 12)}</span>
                  </div>
                  <div className="profile-field">
                    <label>Fecha y hora</label>
                    <span>{selectedTx.date || '—'} {selectedTx.time || ''}</span>
                  </div>
                </div>
              </div>

              {/* Motivo de rechazo si existe */}
              {selectedTx.status === 'rejected' && selectedTx.rejectionReason && (
                <div style={{ 
                  background: '#fee2e2', 
                  border: '1.5px solid #fecaca', 
                  borderRadius: 12, 
                  padding: 16,
                  marginBottom: 20 
                }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#991b1b', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>info</span>
                    Motivo de rechazo
                  </h4>
                  <p style={{ fontSize: '0.88rem', color: '#7f1d1d', margin: 0 }}>
                    {selectedTx.rejectionReason}
                  </p>
                </div>
              )}

              {/* Formulario de rechazo */}
              {selectedTx.status === 'pending' && (
                <div style={{ marginTop: 20 }}>
                  <div className="auth-field">
                    <label>Motivo de rechazo (opcional)</label>
                    <textarea
                      value={rejectionReason}
                      onChange={e => setRejectionReason(e.target.value)}
                      placeholder="Explica por qué se rechaza esta solicitud (mínimo 10 caracteres)..."
                      rows={3}
                      style={{ 
                        width: '100%', 
                        padding: '12px 16px', 
                        border: '2px solid #fed7aa', 
                        borderRadius: 10,
                        fontSize: '0.9rem',
                        fontFamily: 'inherit',
                        resize: 'vertical'
                      }}
                    />
                    <span style={{ fontSize: '0.8rem', color: '#9a3412', marginTop: 4, display: 'block' }}>
                      {rejectionReason.length}/10 caracteres mínimo
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              {selectedTx.status === 'pending' ? (
                <>
                  <button 
                    className="btn btn-outline"
                    onClick={() => handleReject(selectedTx.id)}
                    disabled={actionLoading}
                    style={{ 
                      color: '#dc2626', 
                      borderColor: '#fecaca',
                      background: '#fee2e2' 
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>cancel</span>
                    {actionLoading ? 'Rechazando...' : 'Rechazar'}
                  </button>
                  <button 
                    className="btn btn-primary"
                    onClick={() => handleApprove(selectedTx.id)}
                    disabled={actionLoading}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>check_circle</span>
                    {actionLoading ? 'Aprobando...' : 'Aprobar y Pagar'}
                  </button>
                </>
              ) : (
                <button 
                  className="btn btn-outline"
                  onClick={() => { setSelectedTx(null); setRejectionReason(''); setActionError(''); setActionSuccess('') }}
                >
                  Cerrar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Solicitudes
