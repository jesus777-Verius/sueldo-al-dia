import { useState, useEffect } from 'react'
import api from '../../services/api'
import ConfirmDialog from '../../components/ConfirmDialog'
import Toast from '../../components/Toast'

function AdminOperadores() {
  const [operators, setOperators] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [newOp, setNewOp] = useState({ name: '', email: '', password: '' })
  const [editOp, setEditOp] = useState(null)
  const [error, setError] = useState('')
  
  // Estados para confirmaciones
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, operator: null, action: null })
  const [actionLoading, setActionLoading] = useState(false)
  
  // Estados para validaciones
  const [validationErrors, setValidationErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  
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
  
  // Función para validar email
  const validateEmail = (email) => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailPattern.test(email.trim())
  }
  
  // Función para validar contraseña fuerte
  const validatePassword = (password) => {
    // Mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número
    const hasMinLength = password.length >= 8
    const hasUpperCase = /[A-Z]/.test(password)
    const hasLowerCase = /[a-z]/.test(password)
    const hasNumber = /\d/.test(password)
    
    return {
      isValid: hasMinLength && hasUpperCase && hasLowerCase && hasNumber,
      hasMinLength,
      hasUpperCase,
      hasLowerCase,
      hasNumber
    }
  }
  
  // Función para validar el formulario completo
  const validateForm = () => {
    const errors = {}
    
    if (!newOp.name.trim()) {
      errors.name = 'El nombre es obligatorio'
    }
    
    if (!newOp.email.trim()) {
      errors.email = 'El correo electrónico es obligatorio'
    } else if (!validateEmail(newOp.email)) {
      errors.email = 'Formato de correo electrónico inválido'
    }
    
    if (!newOp.password) {
      errors.password = 'La contraseña es obligatoria'
    } else {
      const passwordValidation = validatePassword(newOp.password)
      if (!passwordValidation.isValid) {
        errors.password = 'La contraseña no cumple con los requisitos de seguridad'
      }
    }
    
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }
  
  // Limpiar errores de validación cuando cambia el input
  const handleInputChange = (field, value) => {
    setNewOp(prev => ({ ...prev, [field]: value }))
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  useEffect(() => {
    api.get('/admin/operators')
      .then(res => setOperators(res.data))
      .catch(err => setError(err.response?.data?.error || 'Ocurrió un error, intenta de nuevo'))
  }, [])

  const filteredOperators = operators.filter(o =>
    !search || o.name?.toLowerCase().includes(search.toLowerCase()) || o.email?.toLowerCase().includes(search.toLowerCase())
  )

  const handleStatusChange = (operator, newStatus) => {
    // Acciones que requieren confirmación
    if (newStatus === 'inactivo') {
      setConfirmDialog({
        isOpen: true,
        operator,
        action: 'suspend',
        newStatus
      })
    } else if (newStatus === 'activo' && operator.status === 'inactivo') {
      setConfirmDialog({
        isOpen: true,
        operator,
        action: 'reactivate',
        newStatus
      })
    } else {
      // Sin confirmación
      handleStatus(operator.id, newStatus)
    }
  }

  const handleStatus = (id, status) => {
    setError('')
    setActionLoading(true)
    
    api.patch(`/admin/operators/${id}/status`, { status })
      .then(() => {
        setOperators(prev => prev.map(o => o.id === id ? { ...o, status } : o))
        setConfirmDialog({ isOpen: false, operator: null, action: null })
        
        // Mostrar mensaje de éxito
        const statusText = status === 'activo' ? 'activado' : 'suspendido'
        setToast({ show: true, message: `Operador ${statusText} exitosamente`, type: 'success' })
      })
      .catch(err => setError(err.response?.data?.error || 'Ocurrió un error, intenta de nuevo'))
      .finally(() => setActionLoading(false))
  }

  const handleConfirmAction = () => {
    if (confirmDialog.operator && confirmDialog.newStatus) {
      handleStatus(confirmDialog.operator.id, confirmDialog.newStatus)
    }
  }

  const handleCreate = (e) => {
    e.preventDefault()
    setError('')
    
    // Validar formulario antes de enviar
    if (!validateForm()) {
      return
    }
    
    api.post('/admin/operators', newOp)
      .then(res => {
        setOperators(prev => [...prev, res.data])
        setShowModal(false)
        setNewOp({ name: '', email: '', password: '' })
        setValidationErrors({})
        setShowPassword(false)
        
        // Mostrar mensaje de éxito
        setToast({ show: true, message: 'Operador creado exitosamente', type: 'success' })
      })
      .catch(err => setError(err.response?.data?.error || 'Ocurrió un error, intenta de nuevo'))
  }

  const avatarColor = (name) => {
    const colors = ['#f59e0b', '#8b5cf6', '#10b981', '#ec4899', '#3b82f6', '#ef4444']
    let hash = 0
    for (let i = 0; i < (name || '').length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
    return colors[Math.abs(hash) % colors.length]
  }

  const initials = (name) => {
    if (!name) return '??'
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  }

  const getConfirmDialogConfig = () => {
    const { action, operator } = confirmDialog
    
    if (action === 'suspend') {
      return {
        title: 'Suspender operador',
        message: '¿Estás seguro de que deseas suspender este operador? No podrá acceder al sistema.',
        confirmText: 'Sí, suspender',
        type: 'danger',
        details: (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>Operador:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{operator?.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>Email:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{operator?.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>Operaciones hoy:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{operator?.operationsToday || 0}</span>
            </div>
          </div>
        )
      }
    }
    
    if (action === 'reactivate') {
      return {
        title: 'Reactivar operador',
        message: '¿Estás seguro de que deseas reactivar este operador? Podrá acceder al sistema nuevamente.',
        confirmText: 'Sí, reactivar',
        type: 'success',
        details: (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>Operador:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{operator?.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#78716c', fontSize: '0.875rem' }}>Email:</span>
              <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{operator?.email}</span>
            </div>
          </div>
        )
      }
    }
    
    return {}
  }
  
  // Obtener validación de contraseña en tiempo real
  const passwordValidation = newOp.password ? validatePassword(newOp.password) : null

  return (
    <div>
      <div className="dash-page-header">
        <h1>Gestión de Operadores</h1>
        <p className="dash-page-sub">Administra los operadores que procesan las solicitudes</p>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 16 }}>
        <OpTile icon="support_agent" label="Operadores totales" value={operators.length} />
        <OpTile icon="check_circle" label="Activos" value={operators.filter(o => (o.status || '').toLowerCase() === 'activo').length} good />
        <OpTile icon="block" label="Suspendidos" value={operators.filter(o => (o.status || '').toLowerCase() !== 'activo').length} warn />
      </div>

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Nuevo operador</button>
        </div>
        <div className="dash-search">
          <input type="text" placeholder="Buscar operador..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="dash-card-grid">
        {filteredOperators.map(o => (
          <div className="dash-card" key={o.id}>
            <div className="operator-card">
              <div className="operator-avatar" style={{ background: avatarColor(o.name) }}>{initials(o.name)}</div>
              <div className="operator-info">
                <strong>{o.name}</strong>
                <span>{o.email}</span>
                <span className={`status-badge ${o.status === 'activo' || o.status === 'Activo' ? 'success' : 'error'}`}>
                  {o.status === 'activo' || o.status === 'Activo' ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              <div className="operator-stats">
                <span><strong>{o.operationsToday || 0}</strong> ops hoy</span>
                <span><strong>{o.effectiveness || 0}%</strong> efectividad</span>
              </div>
              <div className="action-btns">
                <button className="btn btn-sm btn-outline" onClick={() => setEditOp(o)}>Editar</button>
                {(o.status === 'activo' || o.status === 'Activo') ? (
                  <button className="btn btn-sm btn-outline" style={{ borderColor: '#ef4444', color: '#ef4444' }} onClick={() => handleStatusChange(o, 'inactivo')}>Suspender</button>
                ) : (
                  <button className="btn btn-sm btn-outline" style={{ borderColor: '#10b981', color: '#10b981' }} onClick={() => handleStatusChange(o, 'activo')}>Reactivar</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setValidationErrors({}); setShowPassword(false); }}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nuevo operador</h3>
              <button className="modal-close" onClick={() => { setShowModal(false); setValidationErrors({}); setShowPassword(false); }}><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="auth-field">
                  <label>Nombre completo <span style={{ color: '#dc2626' }}>*</span></label>
                  <div className="input-wrap">
                    <input 
                      type="text" 
                      placeholder="Ej: Juan Pérez" 
                      value={newOp.name} 
                      onChange={e => handleInputChange('name', e.target.value)}
                      style={validationErrors.name ? { borderColor: '#dc2626' } : {}}
                    />
                  </div>
                  {validationErrors.name && (
                    <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>error</span>
                      {validationErrors.name}
                    </div>
                  )}
                </div>
                <div className="auth-field">
                  <label>Correo electrónico <span style={{ color: '#dc2626' }}>*</span></label>
                  <div className="input-wrap">
                    <input 
                      type="email" 
                      placeholder="ejemplo@sueldoaldia.com" 
                      value={newOp.email} 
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
                  <label>Contraseña <span style={{ color: '#dc2626' }}>*</span></label>
                  <div className="input-wrap" style={{ position: 'relative' }}>
                    <input 
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••" 
                      value={newOp.password} 
                      onChange={e => handleInputChange('password', e.target.value)}
                      style={validationErrors.password ? { borderColor: '#dc2626', paddingRight: '2.5rem' } : { paddingRight: '2.5rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '0.5rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        color: '#78716c'
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                  {validationErrors.password && (
                    <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>error</span>
                      {validationErrors.password}
                    </div>
                  )}
                  {/* Indicadores de fortaleza de contraseña */}
                  {newOp.password && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
                      <div style={{ marginBottom: '0.25rem', color: '#78716c', fontWeight: 600 }}>Requisitos de seguridad:</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <PasswordRequirement 
                          met={passwordValidation?.hasMinLength} 
                          text="Mínimo 8 caracteres" 
                        />
                        <PasswordRequirement 
                          met={passwordValidation?.hasUpperCase} 
                          text="Al menos una mayúscula" 
                        />
                        <PasswordRequirement 
                          met={passwordValidation?.hasLowerCase} 
                          text="Al menos una minúscula" 
                        />
                        <PasswordRequirement 
                          met={passwordValidation?.hasNumber} 
                          text="Al menos un número" 
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => { setShowModal(false); setValidationErrors({}); setShowPassword(false); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Crear operador</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editOp && (
        <div className="modal-overlay" onClick={() => setEditOp(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Editar operador</h3>
              <button className="modal-close" onClick={() => setEditOp(null)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="modal-body">
              <p className="dash-page-sub" style={{ marginTop: 0 }}>El nombre y correo son de solo lectura. Puedes cambiar el estado del operador.</p>
              <div className="auth-field">
                <label>Nombre completo</label>
                <div className="input-wrap">
                  <input type="text" value={editOp.name || ''} disabled />
                </div>
              </div>
              <div className="auth-field">
                <label>Correo electrónico</label>
                <div className="input-wrap">
                  <input type="email" value={editOp.email || ''} disabled />
                </div>
              </div>
              <div className="auth-field">
                <label>Estado</label>
                <div className="input-wrap">
                  <select value={editOp.status} onChange={e => setEditOp(prev => ({ ...prev, status: e.target.value }))}>
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setEditOp(null)}>Cancelar</button>
              <button type="button" className="btn btn-primary" onClick={() => { handleStatus(editOp.id, editOp.status); setEditOp(null) }}>Guardar cambios</button>
            </div>
          </div>
        </div>
      )}

      {/* Diálogo de confirmación */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => !actionLoading && setConfirmDialog({ isOpen: false, operator: null, action: null })}
        onConfirm={handleConfirmAction}
        loading={actionLoading}
        {...getConfirmDialogConfig()}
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

function PasswordRequirement({ met, text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: met ? '#16a34a' : '#78716c' }}>
      <span className="material-symbols-outlined" style={{ fontSize: '0.9rem' }}>
        {met ? 'check_circle' : 'radio_button_unchecked'}
      </span>
      <span>{text}</span>
    </div>
  )
}

function OpTile({ icon, label, value, good, warn }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #ffedd5', borderRadius: 14, padding: '0.9rem 1.1rem', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="material-symbols-outlined" style={{ color: good ? '#16a34a' : warn ? '#ea580c' : '#f97316' }}>{icon}</span>
      </div>
      <div>
        <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#431407' }}>{value}</div>
        <div style={{ fontSize: '0.76rem', color: '#9a3412' }}>{label}</div>
      </div>
    </div>
  )
}

export default AdminOperadores
