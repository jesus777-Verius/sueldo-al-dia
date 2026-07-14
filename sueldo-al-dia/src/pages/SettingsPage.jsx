import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import './EmpleadoPortal.css'

function SettingsPage() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [biometricEnabled, setBiometricEnabled] = useState(false)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [pushNotifications, setPushNotifications] = useState(true)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [showHelpModal, setShowHelpModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  const [showPrivacyDataModal, setShowPrivacyDataModal] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  useEffect(() => {
    loadSecuritySettings()
  }, [])

  const loadSecuritySettings = async () => {
    try {
      const response = await api.get('/security/settings')
      const settings = response.data
      
      setTwoFactorEnabled(settings.twoFactorEnabled || false)
      setBiometricEnabled(settings.biometricEnabled || false)
      setEmailNotifications(settings.emailNotifications !== false)
      setPushNotifications(settings.pushNotifications !== false)
    } catch (err) {
      console.error('Error al cargar configuración:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleChangePassword = async () => {
    setError('')
    setSuccess('')

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setError('Todos los campos son obligatorios')
      return
    }

    if (passwordForm.newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres')
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError('Las contraseñas no coinciden')
      return
    }

    try {
      await api.post('/security/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      })
      
      setSuccess('✅ Contraseña actualizada correctamente')
      setShowPasswordModal(false)
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      })
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cambiar la contraseña')
    }
  }

  const handleToggle2FA = async (enabled) => {
    try {
      if (enabled) {
        await api.post('/security/2fa/generate')
        setTwoFactorEnabled(true)
        setSuccess('✅ 2FA activado correctamente')
      } else {
        await api.post('/security/2fa/disable')
        setTwoFactorEnabled(false)
        setSuccess('ℹ️ 2FA desactivado')
      }
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al modificar 2FA')
      setTwoFactorEnabled(!enabled)
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleToggleBiometric = async (enabled) => {
    try {
      await api.post('/security/biometric', { enabled })
      setBiometricEnabled(enabled)
      setSuccess(enabled ? '✅ Biometría activada' : 'ℹ️ Biometría desactivada')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al modificar biometría')
      setBiometricEnabled(!enabled)
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleToggleNotifications = async (type, enabled) => {
    try {
      const updates = type === 'email' 
        ? { emailNotifications: enabled }
        : { pushNotifications: enabled }
      
      await api.post('/security/notifications', updates)
      
      if (type === 'email') {
        setEmailNotifications(enabled)
      } else {
        setPushNotifications(enabled)
      }
      
      setSuccess(enabled ? `✅ Notificaciones ${type === 'email' ? 'email' : 'push'} activadas` : `ℹ️ Notificaciones desactivadas`)
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al actualizar notificaciones')
      if (type === 'email') {
        setEmailNotifications(!enabled)
      } else {
        setPushNotifications(!enabled)
      }
      setTimeout(() => setError(''), 3000)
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

  return (
    <div className="employee-portal">
      <header className="portal-header">
        <button 
          className="back-btn" 
          onClick={() => navigate('/empleado')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#9a3412',
            fontSize: '0.95rem',
            fontWeight: '600'
          }}
        >
          <span className="material-symbols-outlined">arrow_back</span>
          Volver
        </button>
        <div className="header-title">
          <h1>Configuración</h1>
        </div>
        <div style={{ width: '60px' }}></div>
      </header>

      <main className="portal-content">
        <div className="portal-section">
          {success && (
            <div className="alert alert-success">
              <span className="material-symbols-outlined">check_circle</span>
              <p>{success}</p>
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              <span className="material-symbols-outlined">error</span>
              <p>{error}</p>
            </div>
          )}

          {/* Seguridad */}
          <div className="settings-card">
            <h3 className="card-subtitle">
              <span className="material-symbols-outlined">security</span>
              Seguridad
            </h3>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">lock</span>
                <div>
                  <p className="settings-label">Cambiar contraseña</p>
                  <p className="settings-description">Actualiza tu contraseña para mayor seguridad</p>
                </div>
              </div>
              <button 
                className="btn-settings-action"
                onClick={() => setShowPasswordModal(true)}
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">shield</span>
                <div>
                  <p className="settings-label">Autenticación de dos factores (2FA)</p>
                  <p className="settings-description">
                    {twoFactorEnabled ? 'Protección adicional activada' : 'Agrega una capa extra de seguridad'}
                  </p>
                </div>
              </div>
              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={twoFactorEnabled}
                  onChange={(e) => handleToggle2FA(e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">fingerprint</span>
                <div>
                  <p className="settings-label">Inicio de sesión biométrico</p>
                  <p className="settings-description">
                    {biometricEnabled ? 'Usa huella digital o Face ID' : 'Acceso rápido con biometría'}
                  </p>
                </div>
              </div>
              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={biometricEnabled}
                  onChange={(e) => handleToggleBiometric(e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          {/* Privacidad */}
          <div className="settings-card">
            <h3 className="card-subtitle">
              <span className="material-symbols-outlined">privacy_tip</span>
              Privacidad
            </h3>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">visibility</span>
                <div>
                  <p className="settings-label">Datos personales</p>
                  <p className="settings-description">Administra tu información y privacidad</p>
                </div>
              </div>
              <button 
                className="btn-settings-action"
                onClick={() => setShowPrivacyDataModal(true)}
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Notificaciones */}
          <div className="settings-card">
            <h3 className="card-subtitle">
              <span className="material-symbols-outlined">notifications</span>
              Notificaciones
            </h3>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">mail</span>
                <div>
                  <p className="settings-label">Notificaciones por email</p>
                  <p className="settings-description">Recibe actualizaciones en tu correo</p>
                </div>
              </div>
              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={emailNotifications}
                  onChange={(e) => handleToggleNotifications('email', e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">notifications_active</span>
                <div>
                  <p className="settings-label">Notificaciones push</p>
                  <p className="settings-description">Alertas en tiempo real</p>
                </div>
              </div>
              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={pushNotifications}
                  onChange={(e) => handleToggleNotifications('push', e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          {/* Soporte */}
          <div className="settings-card">
            <h3 className="card-subtitle">
              <span className="material-symbols-outlined">help</span>
              Ayuda y soporte
            </h3>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">contact_support</span>
                <div>
                  <p className="settings-label">Centro de ayuda</p>
                  <p className="settings-description">Preguntas frecuentes y guías</p>
                </div>
              </div>
              <button 
                className="btn-settings-action"
                onClick={() => setShowHelpModal(true)}
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">mail</span>
                <div>
                  <p className="settings-label">Contactar soporte</p>
                  <p className="settings-description">Envíanos un mensaje</p>
                </div>
              </div>
              <button 
                className="btn-settings-action"
                onClick={() => setShowContactModal(true)}
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Acerca de */}
          <div className="settings-card">
            <h3 className="card-subtitle">
              <span className="material-symbols-outlined">info</span>
              Acerca de
            </h3>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">description</span>
                <div>
                  <p className="settings-label">Términos y condiciones</p>
                </div>
              </div>
              <button 
                className="btn-settings-action"
                onClick={() => setShowTermsModal(true)}
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>

            <div className="settings-item">
              <div className="settings-item-info">
                <span className="material-symbols-outlined">policy</span>
                <div>
                  <p className="settings-label">Política de privacidad</p>
                </div>
              </div>
              <button 
                className="btn-settings-action"
                onClick={() => setShowPrivacyModal(true)}
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>

            <div className="settings-info-row">
              <p className="settings-version">Versión 1.0.0</p>
            </div>
          </div>

          {/* Cerrar sesión */}
          <div className="settings-card">
            <button 
              className="btn-logout-full" 
              onClick={handleLogout}
              style={{ margin: 0 }}
            >
              <span className="material-symbols-outlined">logout</span>
              Cerrar sesión
            </button>
          </div>
        </div>
      </main>

      {/* Modal de cambio de contraseña */}
      {showPasswordModal && (
        <div className="modal-overlay" onClick={() => setShowPasswordModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <span className="material-symbols-outlined">lock</span>
                Cambiar contraseña
              </h3>
              <button 
                className="modal-close-btn"
                onClick={() => setShowPasswordModal(false)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="modal-body">
              {error && (
                <div className="alert alert-error" style={{ marginBottom: '16px' }}>
                  <span className="material-symbols-outlined">error</span>
                  <p>{error}</p>
                </div>
              )}

              <div className="form-field">
                <label>
                  <span className="material-symbols-outlined">lock</span>
                  Contraseña actual
                </label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                  placeholder="Ingresa tu contraseña actual"
                />
              </div>

              <div className="form-field">
                <label>
                  <span className="material-symbols-outlined">lock_reset</span>
                  Nueva contraseña
                </label>
                <input
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <div className="form-field">
                <label>
                  <span className="material-symbols-outlined">check_circle</span>
                  Confirmar nueva contraseña
                </label>
                <input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                  placeholder="Repite la nueva contraseña"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="btn-cancel"
                onClick={() => {
                  setShowPasswordModal(false)
                  setPasswordForm({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                  })
                  setError('')
                }}
              >
                Cancelar
              </button>
              <button 
                className="btn-save"
                onClick={handleChangePassword}
              >
                <span className="material-symbols-outlined">save</span>
                Cambiar contraseña
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Términos y Condiciones */}
      {showTermsModal && (
        <div className="modal-overlay" onClick={() => setShowTermsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3>
                <span className="material-symbols-outlined">description</span>
                Términos y Condiciones
              </h3>
              <button className="modal-close-btn" onClick={() => setShowTermsModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>1. Aceptación de los Términos</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                Al acceder y utilizar SueldoAlDía, acepta estos Términos y Condiciones.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>2. Descripción del Servicio</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                SueldoAlDía permite solicitar adelantos salariales de forma rápida y segura.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>3. Adelantos Salariales</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                Los adelantos están sujetos a aprobación del empleador y serán descontados de su próxima nómina.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>4. Contacto</h4>
              <p style={{ color: '#78350f', marginBottom: '0', lineHeight: '1.6' }}>
                Dudas: <strong>soporte@sueldoaldia.com</strong>
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-save" onClick={() => setShowTermsModal(false)} style={{ width: '100%' }}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Política de Privacidad */}
      {showPrivacyModal && (
        <div className="modal-overlay" onClick={() => setShowPrivacyModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3>
                <span className="material-symbols-outlined">policy</span>
                Política de Privacidad
              </h3>
              <button className="modal-close-btn" onClick={() => setShowPrivacyModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>1. Información que Recopilamos</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                Recopilamos información personal como nombre, email, cédula, datos bancarios y de empleo.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>2. Uso de la Información</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                Usamos su información para procesar adelantos, verificar identidad y mejorar el servicio.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>3. Seguridad</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                Implementamos medidas de seguridad para proteger su información personal.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>4. Sus Derechos</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                Tiene derecho a acceder, rectificar y solicitar eliminación de sus datos.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>5. Contacto</h4>
              <p style={{ color: '#78350f', marginBottom: '0', lineHeight: '1.6' }}>
                Privacidad: <strong>privacidad@sueldoaldia.com</strong>
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-save" onClick={() => setShowPrivacyModal(false)} style={{ width: '100%' }}>
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Centro de Ayuda */}
      {showHelpModal && (
        <div className="modal-overlay" onClick={() => setShowHelpModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3><span className="material-symbols-outlined">contact_support</span>Centro de Ayuda</h3>
              <button className="modal-close-btn" onClick={() => setShowHelpModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>💰 ¿Cómo solicito un adelanto?</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                1. Ve a Inicio<br/>2. Verifica tu saldo<br/>3. Ingresa el monto<br/>4. Presiona Solicitar ahora
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>⏱️ ¿Cuánto tarda?</h4>
              <p style={{ color: '#78350f', marginBottom: '20px', lineHeight: '1.6' }}>
                Máximo 24 horas hábiles tras aprobación.
              </p>
              <h4 style={{ color: '#431407', marginBottom: '16px' }}>❓ ¿Más ayuda?</h4>
              <p style={{ color: '#78350f', marginBottom: '0', lineHeight: '1.6' }}>
                <strong>soporte@sueldoaldia.com</strong><br/>WhatsApp: <strong>+58 424-1234567</strong>
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn-save" onClick={() => setShowHelpModal(false)} style={{ width: '100%' }}>Entendido</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Contactar Soporte */}
      {showContactModal && (
        <div className="modal-overlay" onClick={() => setShowContactModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3><span className="material-symbols-outlined">mail</span>Contactar Soporte</h3>
              <button className="modal-close-btn" onClick={() => setShowContactModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div style={{background: 'linear-gradient(135deg, #fff7ed, #ffedd5)', border: '2px solid #fed7aa', borderRadius: '16px', padding: '20px', marginBottom: '16px'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px'}}>
                  <span className="material-symbols-outlined" style={{color: '#f97316', fontSize: '28px'}}>email</span>
                  <div>
                    <p style={{margin: 0, fontSize: '0.85rem', color: '#9a3412', fontWeight: 600}}>Email</p>
                    <p style={{margin: 0, fontSize: '1rem', color: '#431407', fontWeight: 700}}>soporte@sueldoaldia.com</p>
                  </div>
                </div>
                <button style={{width: '100%', padding: '12px', background: '#f97316', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer'}} onClick={() => window.location.href = 'mailto:soporte@sueldoaldia.com'}>Enviar Email</button>
              </div>
              <div style={{background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: '2px solid #bbf7d0', borderRadius: '16px', padding: '20px'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px'}}>
                  <span className="material-symbols-outlined" style={{color: '#10b981', fontSize: '28px'}}>phone</span>
                  <div>
                    <p style={{margin: 0, fontSize: '0.85rem', color: '#065f46', fontWeight: 600}}>WhatsApp</p>
                    <p style={{margin: 0, fontSize: '1rem', color: '#064e3b', fontWeight: 700}}>+58 424-1234567</p>
                  </div>
                </div>
                <button style={{width: '100%', padding: '12px', background: '#10b981', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer'}} onClick={() => window.open('https://wa.me/584241234567', '_blank')}>Abrir WhatsApp</button>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-save" onClick={() => setShowContactModal(false)} style={{ width: '100%' }}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Datos Personales */}
      {showPrivacyDataModal && (
        <div className="modal-overlay" onClick={() => setShowPrivacyDataModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3><span className="material-symbols-outlined">visibility</span>Datos Personales</h3>
              <button className="modal-close-btn" onClick={() => setShowPrivacyDataModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{background: 'linear-gradient(135deg, #fff7ed, #ffedd5)', border: '2px solid #fed7aa', borderRadius: '14px', padding: '16px', cursor: 'pointer'}} onClick={() => { setShowPrivacyDataModal(false); navigate('/empleado'); }}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
                    <span className="material-symbols-outlined" style={{color: '#f97316', fontSize: '28px'}}>person</span>
                    <div style={{flex: 1}}>
                      <p style={{margin: 0, fontSize: '0.95rem', color: '#431407', fontWeight: 600}}>Ver mi perfil</p>
                      <p style={{margin: 0, fontSize: '0.8rem', color: '#9a3412'}}>Consulta tu información</p>
                    </div>
                    <span className="material-symbols-outlined" style={{color: '#f97316'}}>arrow_forward</span>
                  </div>
                </div>
                <div style={{background: 'linear-gradient(135deg, #fef3c7, #fde68a)', border: '2px solid #fcd34d', borderRadius: '14px', padding: '16px'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px'}}>
                    <span className="material-symbols-outlined" style={{color: '#d97706', fontSize: '28px'}}>shield</span>
                    <p style={{margin: 0, fontSize: '0.95rem', color: '#78350f', fontWeight: 600}}>Protección de Datos</p>
                  </div>
                  <p style={{margin: 0, fontSize: '0.85rem', color: '#92400e', lineHeight: '1.5'}}>
                    ✓ Encriptación de extremo a extremo<br/>✓ Verificación KYC completa<br/>✓ Cumplimiento LOPD
                  </p>
                </div>
                <div style={{background: 'linear-gradient(135deg, #fce7f3, #fbcfe8)', border: '2px solid #f9a8d4', borderRadius: '14px', padding: '16px'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px'}}>
                    <span className="material-symbols-outlined" style={{color: '#db2777', fontSize: '28px'}}>vpn_key</span>
                    <p style={{margin: 0, fontSize: '0.95rem', color: '#831843', fontWeight: 600}}>Tus Derechos</p>
                  </div>
                  <p style={{margin: 0, fontSize: '0.85rem', color: '#9f1239', lineHeight: '1.5'}}>
                    • Acceder a tus datos<br/>• Rectificar información<br/>• Solicitar eliminación<br/>• Portabilidad de datos
                  </p>
                </div>
                <div style={{background: 'linear-gradient(135deg, #fee2e2, #fecaca)', border: '2px solid #fca5a5', borderRadius: '14px', padding: '16px'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px'}}>
                    <span className="material-symbols-outlined" style={{color: '#dc2626', fontSize: '28px'}}>delete_forever</span>
                    <p style={{margin: 0, fontSize: '0.95rem', color: '#7f1d1d', fontWeight: 600}}>Eliminar Cuenta</p>
                  </div>
                  <p style={{margin: '0 0 10px', fontSize: '0.85rem', color: '#991b1b', lineHeight: '1.4'}}>Elimina tu cuenta permanentemente</p>
                  <button style={{width: '100%', padding: '10px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer'}} onClick={() => window.location.href = 'mailto:privacidad@sueldoaldia.com?subject=Solicitud de Eliminación de Cuenta'}>Solicitar Eliminación</button>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-save" onClick={() => setShowPrivacyDataModal(false)} style={{ width: '100%' }}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SettingsPage
