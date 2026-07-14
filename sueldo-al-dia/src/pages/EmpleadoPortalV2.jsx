import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import ProfilePhotoUpload from '../components/ProfilePhotoUpload'
import PaymentMethodConfig from '../components/PaymentMethodConfig'
import './EmpleadoPortal.css'

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('es-VE', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount)
}

function EmpleadoPortalV2() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [employee, setEmployee] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [availableAmount, setAvailableAmount] = useState(0)
  const [requestAmount, setRequestAmount] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('home')
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [biometricEnabled, setBiometricEnabled] = useState(false)
  const [profilePhoto, setProfilePhoto] = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  
  // Estados para editar perfil
  const [editMode, setEditMode] = useState(false)
  const [profileForm, setProfileForm] = useState({
    name: '',
    ci: '',
    phone: '',
    email: '',
  })
  
  // Estados para método de pago
  const [editPaymentMode, setEditPaymentMode] = useState(false)
  const [paymentForm, setPaymentForm] = useState({
    paymentMethodType: '',
    paymentBank: '',
    paymentAccountNumber: '',
    paymentPhone: '',
    paymentHolderId: '',
    paymentHolderName: '',
  })

  useEffect(() => {
    fixEmployeeIfNeeded()
  }, [])

  const fixEmployeeIfNeeded = async () => {
    try {
      if (!user.employeeId) {
        await api.post('/auth/fix-my-employee')
        window.location.reload()
        return
      }
      
      fetchEmployeeData()
    } catch (err) {
      console.error('Error al arreglar empleado:', err)
      fetchEmployeeData()
    }
  }

  const fetchEmployeeData = async () => {
    try {
      const [employeeRes, transactionsRes, balanceRes, notificationsRes] = await Promise.all([
        api.get(`/employees/${user.employeeId}`),
        api.get(`/employees/${user.employeeId}/transactions`),
        api.get(`/employees/available-balance`).catch(() => null),
        api.get('/employees/my-notifications').catch(() => null)
      ])
      
      const emp = employeeRes.data.data || employeeRes.data
      setEmployee(emp)
      setProfilePhoto(emp.profilePhoto || user.profilePhoto || null)
      
      setProfileForm({
        name: emp.name || user.name || '',
        ci: emp.ci || user.ci || '',
        phone: emp.phone || user.phone || '',
        email: user.email || '',
      })
      
      const txData = Array.isArray(transactionsRes.data) ? transactionsRes.data : (transactionsRes.data?.data || [])
      setTransactions(txData)
      
      if (balanceRes && balanceRes.data) {
        setAvailableAmount(balanceRes.data.available || 0)
      } else {
        const dailySalary = (emp.salary || 0) / 30
        const earned = dailySalary * (emp.daysWorked || 0)
        const limit = (emp.limitPct || 40) / 100
        const available = Math.floor(earned * limit * 100) / 100
        setAvailableAmount(available)
      }

      if (notificationsRes && notificationsRes.data) {
        const notifData = notificationsRes.data
        const count = typeof notifData.Count === 'number' ? notifData.Count : (Array.isArray(notifData.value) ? notifData.value.filter(n => !n.read).length : 0)
        setUnreadCount(count)
      }
      
      setLoading(false)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudieron cargar tus datos')
      setLoading(false)
    }
  }

  const handleRequestAdvance = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    
    const amount = parseFloat(requestAmount)
    
    if (!amount || amount <= 0) {
      setError('Ingresa un monto válido')
      return
    }
    
    if (amount > availableAmount) {
      setError(`El monto excede tu disponible (${formatCurrency(availableAmount)})`)
      return
    }
    
    try {
      await api.post('/transactions', {
        employeeId: user.employeeId,
        amountRequested: amount,
        method: employee?.paymentMethodType || 'PagoMovil'
      })
      
      setSuccess('¡Solicitud enviada! Estamos procesando tu adelanto')
      setRequestAmount('')
      setTimeout(() => {
        fetchEmployeeData()
        setSuccess('')
      }, 2000)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo procesar tu solicitud')
    }
  }

  const handleProfileFormChange = (e) => {
    const { name, value } = e.target
    setProfileForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSaveProfile = async () => {
    setError('')
    setSuccess('')

    if (profileForm.phone && !/^0\d{3}[-]?\d{7}$/.test(profileForm.phone.replace(/\s/g, ''))) {
      setError('El teléfono debe tener formato venezolano (0XXX-XXXXXXX)')
      return
    }

    try {
      await api.patch(`/employees/${user.employeeId}`, profileForm)
      setSuccess('✅ Perfil actualizado correctamente')
      setEditMode(false)
      await fetchEmployeeData()
      setTimeout(() => setSuccess(''), 2000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al actualizar perfil')
    }
  }

  const handlePhotoUpdate = (newPhoto) => {
    setProfilePhoto(newPhoto)
  }

  const handleWithdrawal = async (transactionId, bankName) => {
    setError('')
    setSuccess('')

    try {
      const confirmMsg = `¿Confirmas que deseas retirar en ${bankName}?\n\nEl dinero se transferirá a tu cuenta en las próximas 24 horas.`
      
      if (window.confirm(confirmMsg)) {
        // TODO: Replace with real withdrawal API endpoint: await api.post(`/transactions/${transactionId}/withdraw`, { bank: bankName })
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        setSuccess(`✅ Retiro procesado exitosamente en ${bankName}`)
        await fetchEmployeeData()
        
        setTimeout(() => {
          setSuccess('')
          setActiveTab('history')
        }, 3000)
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error al procesar el retiro')
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (loading) {
    return (
      <div className="employee-portal">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Cargando...</p>
        </div>
      </div>
    )
  }

  const pendingCount = transactions.filter(t => t.status === 'pending').length
  const paidCount = transactions.filter(t => t.status === 'paid').length
  const hasPaymentMethod = employee?.paymentMethodType
  const isProfileIncomplete = !profileForm.name || !profileForm.ci || !profileForm.phone
  const needsKYC = !user?.kycStatus || user?.kycStatus !== 'approved'
  const needsCompany = !user?.companyId

  return (
    <div className="employee-portal">
      {/* Header */}
      <header className="portal-header">
        <div className="header-title">
          <h1>SueldoAlDía</h1>
          <span className="header-subtitle">Portal del Empleado</span>
        </div>
        <div className="header-actions">
          <button 
            className="notification-btn" 
            title="Notificaciones"
            aria-label="Notificaciones"
            onClick={() => navigate('/empleado/notificaciones')}
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>
          
          {needsCompany && (
            <button 
              className="notification-btn" 
              title="Buscar empresa"
              aria-label="Buscar empresa"
              onClick={() => navigate('/buscar-empresa')}
            >
              <span className="material-symbols-outlined">business</span>
              <span className="notification-badge">!</span>
            </button>
          )}

          <button 
            className="notification-btn" 
            title="Soporte"
            aria-label="Soporte"
            onClick={() => navigate('/empleado/soporte')}
          >
            <span className="material-symbols-outlined">support_agent</span>
          </button>

          <button 
            className="notification-btn" 
            title="Configuración"
            aria-label="Configuración"
            onClick={() => navigate('/empleado/configuracion')}
          >
            <span className="material-symbols-outlined">settings</span>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="portal-content">
        {/* Tab: Home */}
        {activeTab === 'home' && (
          <div className="portal-section">
            {needsKYC && (
              <div className="alert alert-warning" style={{ cursor: 'pointer' }} onClick={() => navigate('/kyc/empleado')}>
                <span className="material-symbols-outlined">verified_user</span>
                <div>
                  <strong>¡Verifica tu identidad!</strong>
                  <p>Completa tu verificación KYC para desbloquear todas las funciones</p>
                </div>
                <span className="material-symbols-outlined">arrow_forward</span>
              </div>
            )}

            {!needsKYC && needsCompany && (
              <div className="alert alert-info" style={{ cursor: 'pointer' }} onClick={() => navigate('/buscar-empresa')}>
                <span className="material-symbols-outlined">business</span>
                <div>
                  <strong>¡Vincula tu empresa!</strong>
                  <p>Busca y envía solicitud a la empresa donde trabajas para empezar a solicitar adelantos</p>
                </div>
                <span className="material-symbols-outlined">arrow_forward</span>
              </div>
            )}

            {isProfileIncomplete && (
              <div className="alert alert-warning" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('profile')}>
                <span className="material-symbols-outlined">person</span>
                <div>
                  <strong>Completa tu perfil</strong>
                  <p>Agrega tu información personal para continuar</p>
                </div>
                <span className="material-symbols-outlined">arrow_forward</span>
              </div>
            )}

            {error && (
              <div className="alert alert-error">
                <span className="material-symbols-outlined">error</span>
                <p>{error}</p>
              </div>
            )}
            {success && (
              <div className="alert alert-success">
                <span className="material-symbols-outlined">check_circle</span>
                <p>{success}</p>
              </div>
            )}

            <div className="balance-card">
              <div className="balance-header">
                <span className="material-symbols-outlined">account_balance_wallet</span>
                <h2>Saldo disponible</h2>
              </div>
              <div className="balance-amount">
                {formatCurrency(availableAmount)}
              </div>
              <div className="balance-info">
                <div className="info-item">
                  <span className="material-symbols-outlined">calendar_today</span>
                  <span style={{ color: '#000' }}>{employee?.daysWorked || 0} días trabajados</span>
                </div>
                <div className="info-item">
                  <span className="material-symbols-outlined">trending_up</span>
                  <span style={{ color: '#000' }}>{employee?.limitPct || 40}% límite</span>
                </div>
              </div>
            </div>

            <div className="request-card">
              <h3 className="card-title">
                <span className="material-symbols-outlined">add_circle</span>
                Solicitar adelanto
              </h3>
              
              {!hasPaymentMethod && (
                <div className="alert alert-warning">
                  <span className="material-symbols-outlined">warning</span>
                  <p>Configura tu método de pago en tu perfil para solicitar adelantos</p>
                </div>
              )}
              
              {pendingCount > 0 && (
                <div className="alert alert-info">
                  <span className="material-symbols-outlined">info</span>
                  <p>Tienes {pendingCount} solicitud{pendingCount > 1 ? 'es' : ''} pendiente{pendingCount > 1 ? 's' : ''}</p>
                </div>
              )}
              
              <form onSubmit={handleRequestAdvance} className="request-form">
                <div className="form-group">
                  <label htmlFor="amount">
                    <span className="material-symbols-outlined">payments</span>
                    Monto a solicitar
                  </label>
                  <div className="input-wrapper">
                    <span className="input-prefix">$</span>
                    <input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="1"
                      max={availableAmount}
                      value={requestAmount}
                      onChange={(e) => setRequestAmount(e.target.value)}
                      placeholder="0.00"
                      disabled={!hasPaymentMethod || pendingCount > 0}
                      className="amount-input"
                    />
                  </div>
                  <div className="quick-amounts">
                    <button
                      type="button"
                      onClick={() => setRequestAmount((availableAmount * 0.25).toFixed(2))}
                      disabled={!hasPaymentMethod || pendingCount > 0}
                      className="quick-btn"
                    >
                      25%
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequestAmount((availableAmount * 0.50).toFixed(2))}
                      disabled={!hasPaymentMethod || pendingCount > 0}
                      className="quick-btn"
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequestAmount((availableAmount * 0.75).toFixed(2))}
                      disabled={!hasPaymentMethod || pendingCount > 0}
                      className="quick-btn"
                    >
                      75%
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequestAmount(availableAmount.toFixed(2))}
                      disabled={!hasPaymentMethod || pendingCount > 0}
                      className="quick-btn"
                    >
                      Todo
                    </button>
                  </div>
                </div>
                
                <button
                  type="submit"
                  disabled={!hasPaymentMethod || pendingCount > 0 || !requestAmount}
                  className="btn btn-primary btn-large"
                >
                  <span className="material-symbols-outlined">send</span>
                  Solicitar ahora
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tab: History */}
        {activeTab === 'history' && (
          <div className="portal-section">
            <h2 className="section-title">
              <span className="material-symbols-outlined">history</span>
              Mis solicitudes
            </h2>
            
            {transactions.length === 0 ? (
              <div className="empty-state">
                <span className="material-symbols-outlined">inbox</span>
                <p>No tienes solicitudes aún</p>
              </div>
            ) : (
              <div className="transactions-list">
                {transactions.map((tx) => {
                  const statusConfig = {
                    pending: { icon: 'schedule', class: 'status-pending', text: 'Pendiente' },
                    paid: { icon: 'check_circle', class: 'status-success', text: 'Pagado' },
                    rejected: { icon: 'cancel', class: 'status-error', text: 'Rechazado' },
                  }
                  const config = statusConfig[tx.status] || statusConfig.pending
                  
                  return (
                    <div key={tx.id} className="transaction-item">
                      <div className={`transaction-icon ${config.class}`}>
                        <span className="material-symbols-outlined">{config.icon}</span>
                      </div>
                      <div className="transaction-info">
                        <div className="transaction-header">
                          <span className="transaction-amount">{formatCurrency(tx.amountRequested)}</span>
                          <span className={`transaction-status ${config.class}`}>{config.text}</span>
                        </div>
                        <div className="transaction-details">
                          <span>{tx.date || 'Sin fecha'}</span>
                          {tx.rejectionReason && (
                            <span className="rejection-reason">
                              <span className="material-symbols-outlined">info</span>
                              {tx.rejectionReason}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab: Withdrawals - NUEVA SECCIÓN */}
        {activeTab === 'withdrawals' && (
          <div className="portal-section">
            <h2 className="section-title">
              <span className="material-symbols-outlined">account_balance</span>
              Retiros Disponibles
            </h2>

            {transactions.filter(t => t.status === 'paid').length === 0 ? (
              <div className="empty-state">
                <span className="material-symbols-outlined">account_balance_wallet</span>
                <p>No tienes retiros disponibles</p>
                <small style={{ marginTop: '8px', color: '#94a3b8', display: 'block' }}>
                  Solicita un adelanto desde la pestaña Inicio
                </small>
              </div>
            ) : (
              <>
                <div className="alert alert-info" style={{ marginBottom: '20px' }}>
                  <span className="material-symbols-outlined">info</span>
                  <div>
                    <strong>Retira tu dinero</strong>
                    <p style={{ margin: '4px 0 0' }}>Selecciona el banco de tu preferencia para retirar tu adelanto aprobado</p>
                  </div>
                </div>

                <div className="withdrawals-list">
                  {transactions.filter(t => t.status === 'paid').map((tx) => (
                    <div key={tx.id} className="withdrawal-card">
                      <div className="withdrawal-header">
                        <div className="withdrawal-amount-lg">
                          {formatCurrency(tx.amountRequested)}
                        </div>
                        <span className="withdrawal-status">
                          <span className="material-symbols-outlined">check_circle</span>
                          Aprobado
                        </span>
                      </div>

                      <div className="withdrawal-details">
                        <p><strong>Fecha de solicitud:</strong> {tx.date || new Date().toLocaleDateString('es-VE')}</p>
                        <p><strong>ID de transacción:</strong> #{tx.id.slice(0, 8)}</p>
                      </div>

                      <div className="bank-selector">
                        <h4>
                          <span className="material-symbols-outlined" style={{ fontSize: '20px', marginRight: '8px' }}>account_balance</span>
                          Selecciona tu banco
                        </h4>
                        <div className="bank-options">
                          <button 
                            className="bank-option"
                            onClick={() => handleWithdrawal(tx.id, 'Banco Mercantil')}
                          >
                            <div className="bank-icon">🏦</div>
                            <span>Banco Mercantil</span>
                          </button>
                          
                          <button 
                            className="bank-option"
                            onClick={() => handleWithdrawal(tx.id, 'Banco de Venezuela')}
                          >
                            <div className="bank-icon">🏦</div>
                            <span>Banco de Venezuela</span>
                          </button>
                          
                          <button 
                            className="bank-option"
                            onClick={() => handleWithdrawal(tx.id, 'Banesco')}
                          >
                            <div className="bank-icon">🏦</div>
                            <span>Banesco</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab: Profile */}
        {activeTab === 'profile' && (
          <div className="portal-section">
            <h2 className="section-title">
              <span className="material-symbols-outlined">person</span>
              Mi Perfil
            </h2>

            <div className="profile-photo-section">
              <ProfilePhotoUpload
                userId={user.id}
                employeeId={user.employeeId}
                currentPhoto={profilePhoto}
                onPhotoUpdate={handlePhotoUpdate}
              />
            </div>

            <div className="profile-card">
              <div className="profile-header-actions">
                <h3>Información personal</h3>
                {!editMode ? (
                  <button className="btn-edit" onClick={() => setEditMode(true)}>
                    <span className="material-symbols-outlined">edit</span>
                    Editar
                  </button>
                ) : (
                  <div className="edit-actions">
                    <button className="btn-cancel" onClick={() => setEditMode(false)}>
                      Cancelar
                    </button>
                    <button className="btn-save" onClick={handleSaveProfile}>
                      <span className="material-symbols-outlined">save</span>
                      Guardar
                    </button>
                  </div>
                )}
              </div>

              {editMode ? (
                <div className="profile-form">
                  <div className="form-field">
                    <label>
                      <span className="material-symbols-outlined">person</span>
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={profileForm.name}
                      onChange={handleProfileFormChange}
                      placeholder="Ej: Juan Pérez"
                    />
                  </div>

                  <div className="form-field">
                    <label>
                      <span className="material-symbols-outlined">badge</span>
                      Cédula
                    </label>
                    <input
                      type="text"
                      name="ci"
                      value={profileForm.ci}
                      onChange={handleProfileFormChange}
                      placeholder="V-12345678"
                    />
                  </div>

                  <div className="form-field">
                    <label>
                      <span className="material-symbols-outlined">phone</span>
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={profileForm.phone}
                      onChange={handleProfileFormChange}
                      placeholder="0424-1234567"
                    />
                  </div>

                  <div className="form-field">
                    <label>
                      <span className="material-symbols-outlined">email</span>
                      Correo
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={profileForm.email}
                      onChange={handleProfileFormChange}
                      placeholder="correo@ejemplo.com"
                      disabled
                    />
                  </div>
                </div>
              ) : (
                <div className="profile-info-grid">
                  <div className="profile-item">
                    <span className="material-symbols-outlined">person</span>
                    <div>
                      <p className="item-label">Nombre completo</p>
                      <p className="item-value">{profileForm.name || '—'}</p>
                    </div>
                  </div>
                  
                  <div className="profile-item">
                    <span className="material-symbols-outlined">badge</span>
                    <div>
                      <p className="item-label">Cédula</p>
                      <p className="item-value">{profileForm.ci || '—'}</p>
                    </div>
                  </div>
                  
                  <div className="profile-item">
                    <span className="material-symbols-outlined">phone</span>
                    <div>
                      <p className="item-label">Teléfono</p>
                      <p className="item-value">{profileForm.phone || '—'}</p>
                    </div>
                  </div>
                  
                  <div className="profile-item">
                    <span className="material-symbols-outlined">email</span>
                    <div>
                      <p className="item-label">Correo</p>
                      <p className="item-value">{profileForm.email || '—'}</p>
                    </div>
                  </div>

                  {employee?.Department && (
                    <div className="profile-item">
                      <span className="material-symbols-outlined">business</span>
                      <div>
                        <p className="item-label">Departamento</p>
                        <p className="item-value">{employee.Department.name}</p>
                      </div>
                    </div>
                  )}

                  {employee?.Company && (
                    <div className="profile-item">
                      <span className="material-symbols-outlined">domain</span>
                      <div>
                        <p className="item-label">Empresa</p>
                        <p className="item-value">{employee.Company.commercialName || employee.Company.businessName}</p>
                      </div>
                    </div>
                  )}

                  <div className="profile-item">
                    <span className="material-symbols-outlined">payments</span>
                    <div>
                      <p className="item-label">Método de pago</p>
                      <p className="item-value">{employee?.paymentMethodType || 'No configurado'}</p>
                    </div>
                  </div>

                  {user?.kycStatus && (
                    <div className="profile-item">
                      <span className="material-symbols-outlined">verified_user</span>
                      <div>
                        <p className="item-label">Verificación KYC</p>
                        <p className={`item-value status-${user.kycStatus}`}>
                          {user.kycStatus === 'approved' && '✅ Verificado'}
                          {user.kycStatus === 'pending' && '⏳ Pendiente'}
                          {user.kycStatus === 'in_review' && '🔍 En revisión'}
                          {user.kycStatus === 'rejected' && '❌ Rechazado'}
                          {!user.kycStatus && '⚠️ Sin verificar'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button className="btn-logout-full" onClick={handleLogout}>
                <span className="material-symbols-outlined">logout</span>
                Cerrar sesión
              </button>
            </div>

            {/* Configuración de Método de Pago */}
            <PaymentMethodConfig 
              employeeId={user.employeeId}
              initialData={employee}
              onUpdate={fetchEmployeeData}
            />
          </div>
        )}
      </main>

      {/* Bottom Navigation - CON RETIROS */}
      <nav className="bottom-nav">
        <button 
          className={`nav-btn ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => setActiveTab('home')}
        >
          <span className="material-symbols-outlined">home</span>
          <span>Inicio</span>
        </button>
        
        <button 
          className={`nav-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <span className="material-symbols-outlined">history</span>
          <span>Historial</span>
        </button>
        
        <button 
          className={`nav-btn ${activeTab === 'withdrawals' ? 'active' : ''}`}
          onClick={() => setActiveTab('withdrawals')}
        >
          <span className="material-symbols-outlined">account_balance</span>
          <span>Retiros</span>
          {paidCount > 0 && <span className="nav-badge">{paidCount}</span>}
        </button>
        
        <button 
          className={`nav-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <span className="material-symbols-outlined">person</span>
          <span>Perfil</span>
          {isProfileIncomplete && <span className="nav-badge-warning">!</span>}
        </button>
      </nav>
    </div>
  )
}

export default EmpleadoPortalV2
