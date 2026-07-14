import { useState, useEffect } from 'react'
import api from '../../services/api'
import ConfirmDialog from '../../components/ConfirmDialog'
import RejectDialog from '../../components/RejectDialog'
import Toast from '../../components/Toast'

const emptyCompany = { businessName: '', rif: '', commercialName: '', sector: '', email: '', phone: '' }

function AdminEmpresas() {
  const [companies, setCompanies] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [newCompany, setNewCompany] = useState(emptyCompany)
  const [editCompany, setEditCompany] = useState(null)
  const [error, setError] = useState('')
  
  // Filtros avanzados
  const [statusFilter, setStatusFilter] = useState('')
  const [kycFilter, setKycFilter] = useState('')
  const [issuesOnly, setIssuesOnly] = useState(false)
  
  // Estados para confirmaciones
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, company: null, action: null })
  const [rejectDialog, setRejectDialog] = useState({ isOpen: false, company: null })
  const [actionLoading, setActionLoading] = useState(false)
  
  // Estados para validaciones
  const [validationErrors, setValidationErrors] = useState({})
  
  // Estados para Toast
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })
  
  // Auto-cerrar errores después de 5 segundos
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('')
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [error])
  
  // Función para validar RIF (formato venezolano: J-12345678-9)
  const validateRIF = (rif) => {
    const rifPattern = /^[VEJPG]-\d{8}-\d$/i
    return rifPattern.test(rif.trim())
  }
  
  // Función para validar email
  const validateEmail = (email) => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailPattern.test(email.trim())
  }
  
  // Función para validar el formulario completo
  const validateForm = () => {
    const errors = {}
    
    if (!newCompany.businessName.trim()) {
      errors.businessName = 'La razón social es obligatoria'
    }
    
    if (!newCompany.rif.trim()) {
      errors.rif = 'El RIF es obligatorio'
    } else if (!validateRIF(newCompany.rif)) {
      errors.rif = 'Formato de RIF inválido (debe ser: J-12345678-9)'
    }
    
    if (!newCompany.email.trim()) {
      errors.email = 'El correo electrónico es obligatorio'
    } else if (!validateEmail(newCompany.email)) {
      errors.email = 'Formato de correo electrónico inválido'
    }
    
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }
  
  // Limpiar errores de validación cuando cambia el input
  const handleInputChange = (field, value) => {
    setNewCompany(prev => ({ ...prev, [field]: value }))
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const fetchCompanies = () => {
    api.get('/admin/companies')
      .then(res => setCompanies(Array.isArray(res.data) ? res.data : []))
      .catch(err => setError(err.response?.data?.error || 'No se pudieron cargar las empresas'))
  }

  useEffect(() => { fetchCompanies() }, [])

  const filteredCompanies = companies.filter(c =>
    !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.rif?.toLowerCase().includes(search.toLowerCase())
  )

  const handleStatusChange = (company, newStatus) => {
    // Acciones que requieren confirmación
    if (newStatus === 'suspendida') {
      setConfirmDialog({
        isOpen: true,
        company,
        action: 'suspend',
        newStatus
      })
    } else if (newStatus === 'rechazada') {
      setRejectDialog({
        isOpen: true,
        company
      })
    } else if (newStatus === 'activa' && (company.status === 'suspendida' || company.status === 'rechazada')) {
      setConfirmDialog({
        isOpen: true,
        company,
        action: 'reactivate',
        newStatus
      })
    } else {
      // Aprobar no requiere confirmación especial
      handleStatus(company.id, newStatus)
    }
  }

  const handleStatus = (id, status, rejectionReason = null) => {
    setError('')
    setActionLoading(true)
    
    const payload = { status }
    if (rejectionReason) {
      payload.rejectionReason = rejectionReason
    }
    
    api.patch(`/companies/${id}/status`, payload)
      .then(() => {
        setCompanies(prev => prev.map(c => c.id === id ? { ...c, status } : c))
        setEditCompany(prev => prev && prev.id === id ? { ...prev, status } : prev)
        
        // Cerrar diálogos
        setConfirmDialog({ isOpen: false, company: null, action: null })
        setRejectDialog({ isOpen: false, company: null })
        
        // Mostrar mensaje de éxito
        const statusText = status === 'activa' ? 'activada' : status === 'suspendida' ? 'suspendida' : 'rechazada'
        setToast({ show: true, message: `Empresa ${statusText} exitosamente`, type: 'success' })
      })
      .catch(err => setError(err.response?.data?.error || 'No se pudo cambiar el estado de la empresa'))
      .finally(() => setActionLoading(false))
  }

  const handleConfirmAction = () => {
    if (confirmDialog.company && confirmDialog.newStatus) {
      handleStatus(confirmDialog.company.id, confirmDialog.newStatus)
    }
  }

  const handleRejectConfirm = (reason) => {
    if (rejectDialog.company) {
      handleStatus(rejectDialog.company.id, 'rechazada', reason)
    }
  }

  const handleCreate = (e) => {
    e.preventDefault()
    setError('')
    
    // Validar formulario antes de enviar
    if (!validateForm()) {
      return
    }
    
    api.post('/companies', newCompany)
      .then(() => {
        setShowModal(false)
        setNewCompany(emptyCompany)
        setValidationErrors({})
        fetchCompanies()
        
        // Mostrar mensaje de éxito
        setToast({ show: true, message: 'Empresa creada exitosamente', type: 'success' })
      })
      .catch(err => setError(err.response?.data?.error || 'No se pudo crear la empresa'))
  }

  const handleExport = () => {
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const headers = [
      { key: 'name', label: 'Empresa' },
      { key: 'rif', label: 'RIF' },
      { key: 'employees', label: 'Empleados' },
      { key: 'adelantos', label: 'Adelantos (mes)' },
      { key: 'comisiones', label: 'Comisiones' },
      { key: 'status', label: 'Estado' },
    ]
    const csv = [headers.map(h => escape(h.label)).join(',')]
      .concat(filteredCompanies.map(c => headers.map(h => escape(c[h.key])).join(',')))
      .join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'empresas.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const getConfirmDialogConfig = () => {
    const { action, company } = confirmDialog
    
    if (action === 'suspend') {
      return {
        title: 'Suspender empresa',
        message: '¿Estás seguro de que deseas suspender esta empresa? Los empleados no podrán solicitar adelantos.',
        confirmText: 'Sí, suspender',
        type: 'danger',
        details: (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>Empresa:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{company?.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>RIF:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{company?.rif}</span>
            </div>
          </div>
        )
      }
    }
    
    if (action === 'reactivate') {
      return {
        title: 'Reactivar empresa',
        message: '¿Estás seguro de que deseas reactivar esta empresa? Los empleados podrán volver a solicitar adelantos.',
        confirmText: 'Sí, reactivar',
        type: 'success',
        details: (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>Empresa:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{company?.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>RIF:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{company?.rif}</span>
            </div>
          </div>
        )
      }
    }
    
    return {}
  }

  return (
    <div>
      <div className="dash-page-header">
        <h1>Gestión de Empresas</h1>
        <p className="dash-page-sub">Administra las empresas registradas en la plataforma</p>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 16 }}>
        <CoTile icon="apartment" label="Empresas totales" value={companies.length} />
        <CoTile icon="check_circle" label="Activas" value={companies.filter(c => (c.status || '').toLowerCase() === 'activa').length} good />
        <CoTile icon="pending_actions" label="Por aprobar" value={companies.filter(c => (c.status || '').toLowerCase() === 'pendiente').length} warn />
        <CoTile icon="block" label="Suspendidas" value={companies.filter(c => ['suspendida', 'rechazada'].includes((c.status || '').toLowerCase())).length} danger />
      </div>

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Nueva empresa</button>
          <button className="btn btn-outline" onClick={handleExport}>Exportar</button>
        </div>
        <div className="dash-search">
          <input type="text" placeholder="Buscar empresa..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr><th>Empresa</th><th>RIF</th><th>Empleados</th><th>Adelantos (mes)</th><th>Comisiones</th><th>Estado</th><th>Acción</th></tr>
            </thead>
            <tbody>
              {filteredCompanies.length === 0 ? (
                <tr><td colSpan="7" style={{ textAlign: 'center', padding: 40, color: '#a8a29e' }}>No hay empresas registradas</td></tr>
              ) : filteredCompanies.map(c => {
                const st = (c.status || '').toLowerCase()
                return (
                <tr key={c.id}>
                  <td><span className="emp-name">{c.name}</span></td>
                  <td>{c.rif}</td>
                  <td>{c.employees ?? '-'}</td>
                  <td>{c.adelantos != null ? `$${c.adelantos.toLocaleString()}` : '-'}</td>
                  <td>{c.comisiones != null ? `$${c.comisiones.toFixed(2)}` : '-'}</td>
                  <td>
                    <span className={`status-badge ${st === 'activa' ? 'success' : st === 'suspendida' || st === 'rechazada' ? 'error' : 'warning'}`}>
                      {st === 'activa' ? 'Activa' : st === 'suspendida' ? 'Suspendida' : st === 'rechazada' ? 'Rechazada' : 'Pendiente'}
                    </span>
                  </td>
                  <td>
                    <div className="action-btns">
                      <button className="btn btn-sm btn-outline" onClick={() => setEditCompany(c)}>Editar</button>
                      {st === 'activa' && (
                        <button className="btn btn-sm btn-outline" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => handleStatusChange(c, 'suspendida')}>Suspender</button>
                      )}
                      {(st === 'suspendida' || st === 'rechazada') && (
                        <button className="btn btn-sm btn-outline" style={{ borderColor: '#10b981', color: '#10b981' }} onClick={() => handleStatusChange(c, 'activa')}>Reactivar</button>
                      )}
                      {st === 'pendiente' && (
                        <>
                          <button className="btn btn-sm btn-primary" onClick={() => handleStatus(c.id, 'activa')}>Aprobar</button>
                          <button className="btn btn-sm btn-outline" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => handleStatusChange(c, 'rechazada')}>Rechazar</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setValidationErrors({}); }}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nueva empresa</h3>
              <button className="modal-close" onClick={() => { setShowModal(false); setValidationErrors({}); }}><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="auth-field">
                  <label>Razón social <span style={{ color: '#dc2626' }}>*</span></label>
                  <div className="input-wrap">
                    <input 
                      type="text" 
                      placeholder="Ej: Inversiones ACME C.A." 
                      value={newCompany.businessName} 
                      onChange={e => handleInputChange('businessName', e.target.value)}
                      style={validationErrors.businessName ? { borderColor: '#dc2626' } : {}}
                    />
                  </div>
                  {validationErrors.businessName && (
                    <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>error</span>
                      {validationErrors.businessName}
                    </div>
                  )}
                </div>
                <div className="auth-field">
                  <label>RIF <span style={{ color: '#dc2626' }}>*</span></label>
                  <div className="input-wrap">
                    <input 
                      type="text" 
                      placeholder="J-12345678-9" 
                      value={newCompany.rif} 
                      onChange={e => handleInputChange('rif', e.target.value.toUpperCase())}
                      style={validationErrors.rif ? { borderColor: '#dc2626' } : {}}
                    />
                  </div>
                  {validationErrors.rif && (
                    <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>error</span>
                      {validationErrors.rif}
                    </div>
                  )}
                  {!validationErrors.rif && (
                    <div style={{ fontSize: '0.75rem', color: '#78716c', marginTop: '0.25rem' }}>
                      Formato: Letra-12345678-Dígito (ej: J-12345678-9)
                    </div>
                  )}
                </div>
                <div className="auth-field">
                  <label>Nombre comercial</label>
                  <div className="input-wrap">
                    <input 
                      type="text" 
                      placeholder="Ej: ACME" 
                      value={newCompany.commercialName} 
                      onChange={e => handleInputChange('commercialName', e.target.value)}
                    />
                  </div>
                </div>
                <div className="auth-field">
                  <label>Sector</label>
                  <div className="input-wrap">
                    <input 
                      type="text" 
                      placeholder="Ej: Comercio" 
                      value={newCompany.sector} 
                      onChange={e => handleInputChange('sector', e.target.value)}
                    />
                  </div>
                </div>
                <div className="auth-field">
                  <label>Correo electrónico <span style={{ color: '#dc2626' }}>*</span></label>
                  <div className="input-wrap">
                    <input 
                      type="email" 
                      placeholder="contacto@empresa.com" 
                      value={newCompany.email} 
                      onChange={e => handleInputChange('email', e.target.value)}
                      style={validationErrors.email ? { borderColor: '#dc2626' } : {}}
                    />
                  </div>
                  {validationErrors.email && (
                    <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>error</span>
                      {validationErrors.email}
                    </div>
                  )}
                </div>
                <div className="auth-field">
                  <label>Teléfono</label>
                  <div className="input-wrap">
                    <input 
                      type="text" 
                      placeholder="0212-1234567" 
                      value={newCompany.phone} 
                      onChange={e => handleInputChange('phone', e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => { setShowModal(false); setValidationErrors({}); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Crear empresa</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editCompany && (
        <div className="modal-overlay" onClick={() => setEditCompany(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Editar empresa</h3>
              <button className="modal-close" onClick={() => setEditCompany(null)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="modal-body">
              <div className="auth-field">
                <label>Empresa</label>
                <div className="input-wrap">
                  <input type="text" value={editCompany.name || ''} disabled />
                </div>
              </div>
              <div className="auth-field">
                <label>RIF</label>
                <div className="input-wrap">
                  <input type="text" value={editCompany.rif || ''} disabled />
                </div>
              </div>
              <div className="auth-field">
                <label>Estado</label>
                <div className="input-wrap">
                  <select value={editCompany.status} onChange={e => setEditCompany(prev => ({ ...prev, status: e.target.value }))}>
                    <option value="activa">Activa</option>
                    <option value="suspendida">Suspendida</option>
                    <option value="pendiente">Pendiente</option>
                    <option value="rechazada">Rechazada</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setEditCompany(null)}>Cancelar</button>
              <button type="button" className="btn btn-primary" onClick={() => { handleStatus(editCompany.id, editCompany.status); setEditCompany(null) }}>Guardar cambios</button>
            </div>
          </div>
        </div>
      )}

      {/* Diálogos de confirmación */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => !actionLoading && setConfirmDialog({ isOpen: false, company: null, action: null })}
        onConfirm={handleConfirmAction}
        loading={actionLoading}
        {...getConfirmDialogConfig()}
      />

      <RejectDialog
        isOpen={rejectDialog.isOpen}
        onClose={() => !actionLoading && setRejectDialog({ isOpen: false, company: null })}
        onConfirm={handleRejectConfirm}
        transaction={{
          Employee: { 
            name: rejectDialog.company?.name || '',
            ci: rejectDialog.company?.rif || ''
          },
          amountRequested: rejectDialog.company?.employees || 0
        }}
        loading={actionLoading}
      />
      
      {/* Toast de notificaciones */}
      {toast.show && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ show: false, message: '', type: 'success' })}
        />
      )}
    </div>
  )
}

function CoTile({ icon, label, value, good, warn, danger }) {
  const color = good ? '#16a34a' : warn ? '#ea580c' : danger ? '#dc2626' : '#f97316'
  return (
    <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 14, padding: '0.9rem 1.1rem', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="material-symbols-outlined" style={{ color }}>{icon}</span>
      </div>
      <div>
        <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#431407' }}>{value}</div>
        <div style={{ fontSize: '0.76rem', color: '#9a3412' }}>{label}</div>
      </div>
    </div>
  )
}

export default AdminEmpresas
