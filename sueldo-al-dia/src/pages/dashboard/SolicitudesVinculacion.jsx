import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const COLORS = ['#f97316', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899']

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

function SolicitudesVinculacion() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [modalType, setModalType] = useState('approve') // 'approve' o 'reject'
  const [departments, setDepartments] = useState([])
  
  // Form para aprobar
  const [approveForm, setApproveForm] = useState({
    departmentId: '',
    salary: '',
    daysWorked: '0',
    limitPct: '40',
  })
  
  // Form para rechazar
  const [rejectionReason, setRejectionReason] = useState('')
  
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadRequests()
    loadDepartments()
  }, [filter])

  const loadRequests = async () => {
    setLoading(true)
    try {
      const params = filter !== 'all' ? { status: filter } : {}
      const res = await api.get('/employee-requests/company-requests', { params })
      setRequests(res.data)
    } catch (err) {
      console.error('Error al cargar solicitudes:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadDepartments = async () => {
    try {
      const res = await api.get(`/companies/${user.companyId}/departments`)
      const data = Array.isArray(res.data) ? res.data : (res.data.data || [])
      setDepartments(data)
    } catch (err) {
      console.error('Error al cargar departamentos:', err)
    }
  }

  const openApproveModal = (request) => {
    setSelectedRequest(request)
    setModalType('approve')
    setApproveForm({
      departmentId: '',
      salary: request.monthlySalary || '',
      daysWorked: '0',
      limitPct: '40',
    })
    setError('')
    setShowModal(true)
  }

  const openRejectModal = (request) => {
    setSelectedRequest(request)
    setModalType('reject')
    setRejectionReason('')
    setError('')
    setShowModal(true)
  }

  const handleApprove = async () => {
    setError('')

    if (!approveForm.salary || parseFloat(approveForm.salary) <= 0) {
      setError('Debes especificar un salario válido')
      return
    }

    setProcessing(true)

    try {
      await api.post(`/employee-requests/request/${selectedRequest.id}/approve`, {
        departmentId: approveForm.departmentId || null,
        salary: parseFloat(approveForm.salary),
        daysWorked: parseInt(approveForm.daysWorked) || 0,
        limitPct: parseFloat(approveForm.limitPct) || 40,
      })

      // Recargar solicitudes
      await loadRequests()
      setShowModal(false)
      setSelectedRequest(null)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al aprobar la solicitud')
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    setError('')

    if (!rejectionReason || rejectionReason.trim().length < 10) {
      setError('Debes proporcionar un motivo de rechazo (mínimo 10 caracteres)')
      return
    }

    setProcessing(true)

    try {
      await api.post(`/employee-requests/request/${selectedRequest.id}/reject`, {
        rejectionReason: rejectionReason.trim(),
      })

      // Recargar solicitudes
      await loadRequests()
      setShowModal(false)
      setSelectedRequest(null)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al rechazar la solicitud')
    } finally {
      setProcessing(false)
    }
  }

  const filtered = requests
  const pendingCount = requests.filter(r => r.status === 'pending').length

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Solicitudes de Vinculación</h1>
          <p className="dash-page-sub">Gestiona las solicitudes de empleados que quieren unirse a tu empresa</p>
        </div>
        {pendingCount > 0 && (
          <div className="dash-header-actions">
            <span style={{
              background: 'linear-gradient(135deg, #fee2e2, #fecaca)',
              color: '#dc2626',
              padding: '0.5rem 1rem',
              borderRadius: 10,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>notifications_active</span>
              {pendingCount} pendiente{pendingCount > 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
            <span className="material-symbols-outlined" style={{ color: '#d97706' }}>pending_actions</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{requests.filter(r => r.status === 'pending').length}</span>
            <span className="kpi-label">Pendientes</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>check_circle</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{requests.filter(r => r.status === 'approved').length}</span>
            <span className="kpi-label">Aprobadas</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fee2e2, #fecaca)' }}>
            <span className="material-symbols-outlined" style={{ color: '#dc2626' }}>cancel</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{requests.filter(r => r.status === 'rejected').length}</span>
            <span className="kpi-label">Rechazadas</span>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Solicitudes</h2>
          <span className="dash-count">{filtered.length} registros</span>
        </div>

        <div className="dash-toolbar">
          <div className="dash-toolbar-left">
            <div className="filter-chips">
              <button className={`filter-chip ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>pending</span>
                Pendientes
              </button>
              <button className={`filter-chip ${filter === 'approved' ? 'active' : ''}`} onClick={() => setFilter('approved')}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check_circle</span>
                Aprobadas
              </button>
              <button className={`filter-chip ${filter === 'rejected' ? 'active' : ''}`} onClick={() => setFilter('rejected')}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>cancel</span>
                Rechazadas
              </button>
              <button className={`filter-chip ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                Todas
              </button>
            </div>
          </div>
        </div>

        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Cédula</th>
                <th>Cargo</th>
                <th>Departamento</th>
                <th>Salario</th>
                <th>Fecha solicitud</th>
                <th>Estado</th>
                <th style={{ width: 150 }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                    Cargando solicitudes...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8 }}>inbox</span>
                    No hay solicitudes {filter !== 'all' && filter !== 'pending' && `${filter === 'approved' ? 'aprobadas' : 'rechazadas'}`}
                  </td>
                </tr>
              ) : filtered.map((req, idx) => {
                const color = COLORS[idx % COLORS.length]
                const initials = getInitials(req.employeeName)
                
                return (
                  <tr key={req.id}>
                    <td>
                      <div className="emp-cell">
                        <div className="emp-avatar" style={{ background: color }}>{initials}</div>
                        <div>
                          <span className="emp-name">{req.employeeName}</span>
                          <span className="emp-sub">{req.employeeEmail}</span>
                        </div>
                      </div>
                    </td>
                    <td>{req.employeeDocument}</td>
                    <td>{req.position || '—'}</td>
                    <td><span className="dept-badge">{req.departmentName || 'Sin especificar'}</span></td>
                    <td className="td-monto">{req.monthlySalary ? `$${Number(req.monthlySalary).toFixed(2)}` : '—'}</td>
                    <td>{new Date(req.requestDate).toLocaleDateString('es-VE')}</td>
                    <td>
                      <span className={`status-badge ${
                        req.status === 'approved' ? 'success' : 
                        req.status === 'pending' ? 'warning' : 'error'
                      }`}>
                        <span className="material-symbols-outlined status-icon">
                          {req.status === 'approved' ? 'check_circle' : 
                           req.status === 'pending' ? 'pending' : 'cancel'}
                        </span>
                        {req.status === 'approved' ? 'Aprobada' : 
                         req.status === 'pending' ? 'Pendiente' : 'Rechazada'}
                      </span>
                    </td>
                    <td>
                      {req.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-sm"
                            onClick={() => openApproveModal(req)}
                            style={{
                              background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)',
                              color: '#059669',
                              border: 'none',
                              padding: '0.35rem 0.75rem',
                            }}
                            title="Aprobar"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                          </button>
                          <button
                            className="btn btn-sm"
                            onClick={() => openRejectModal(req)}
                            style={{
                              background: 'linear-gradient(135deg, #fee2e2, #fecaca)',
                              color: '#dc2626',
                              border: 'none',
                              padding: '0.35rem 0.75rem',
                            }}
                            title="Rechazar"
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>{modalType === 'approve' ? 'Aprobar Solicitud' : 'Rechazar Solicitud'}</h3>
                <p style={{ fontSize: '0.9rem', color: '#64748b', margin: '0.25rem 0 0' }}>
                  {selectedRequest.employeeName}
                </p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="modal-body">
              {error && <div className="auth-error" style={{ marginBottom: '1rem' }}>{error}</div>}

              {modalType === 'approve' ? (
                <>
                  <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: 10, marginBottom: '1rem' }}>
                    <h4 style={{ fontSize: '0.9rem', color: '#475569', marginBottom: '0.5rem' }}>Información del empleado</h4>
                    <p style={{ margin: '0.25rem 0', fontSize: '0.85rem', color: '#64748b' }}>
                      <strong>Cédula:</strong> {selectedRequest.employeeDocument}
                    </p>
                    <p style={{ margin: '0.25rem 0', fontSize: '0.85rem', color: '#64748b' }}>
                      <strong>Email:</strong> {selectedRequest.employeeEmail}
                    </p>
                    {selectedRequest.employeePhone && (
                      <p style={{ margin: '0.25rem 0', fontSize: '0.85rem', color: '#64748b' }}>
                        <strong>Teléfono:</strong> {selectedRequest.employeePhone}
                      </p>
                    )}
                    {selectedRequest.position && (
                      <p style={{ margin: '0.25rem 0', fontSize: '0.85rem', color: '#64748b' }}>
                        <strong>Cargo solicitado:</strong> {selectedRequest.position}
                      </p>
                    )}
                    {selectedRequest.message && (
                      <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                        <strong>Mensaje:</strong> {selectedRequest.message}
                      </p>
                    )}
                  </div>

                  <div className="auth-field">
                    <label>Departamento</label>
                    <select
                      value={approveForm.departmentId}
                      onChange={e => setApproveForm(prev => ({ ...prev, departmentId: e.target.value }))}
                    >
                      <option value="">Sin departamento</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="auth-field">
                    <label>Salario mensual (USD) *</label>
                    <input
                      type="number"
                      value={approveForm.salary}
                      onChange={e => setApproveForm(prev => ({ ...prev, salary: e.target.value }))}
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                    />
                  </div>

                  <div className="auth-field">
                    <label>Días trabajados actuales</label>
                    <input
                      type="number"
                      value={approveForm.daysWorked}
                      onChange={e => setApproveForm(prev => ({ ...prev, daysWorked: e.target.value }))}
                      min="0"
                      max="15"
                    />
                  </div>

                  <div className="auth-field">
                    <label>Límite de adelanto (%)</label>
                    <input
                      type="number"
                      value={approveForm.limitPct}
                      onChange={e => setApproveForm(prev => ({ ...prev, limitPct: e.target.value }))}
                      min="10"
                      max="80"
                    />
                  </div>

                  <div style={{ background: '#dbeafe', padding: '1rem', borderRadius: 8, fontSize: '0.85rem', color: '#1e40af' }}>
                    <strong>Nota:</strong> Al aprobar, se creará automáticamente el registro del empleado en tu empresa.
                  </div>
                </>
              ) : (
                <>
                  <div className="auth-field">
                    <label>Motivo del rechazo *</label>
                    <textarea
                      value={rejectionReason}
                      onChange={e => setRejectionReason(e.target.value)}
                      rows="4"
                      placeholder="Explica el motivo del rechazo (mínimo 10 caracteres)..."
                    />
                  </div>

                  <div style={{ background: '#fee2e2', padding: '1rem', borderRadius: 8, fontSize: '0.85rem', color: '#991b1b' }}>
                    <strong>Advertencia:</strong> El empleado será notificado del rechazo con el motivo proporcionado.
                  </div>
                </>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setShowModal(false)} disabled={processing}>
                Cancelar
              </button>
              {modalType === 'approve' ? (
                <button className="btn btn-primary" onClick={handleApprove} disabled={processing}>
                  {processing ? 'Aprobando...' : 'Aprobar empleado'}
                  <span className="material-symbols-outlined">check</span>
                </button>
              ) : (
                <button
                  className="btn"
                  onClick={handleReject}
                  disabled={processing}
                  style={{ background: '#dc2626', color: 'white' }}
                >
                  {processing ? 'Rechazando...' : 'Confirmar rechazo'}
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SolicitudesVinculacion
