import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import './Auth.css'

const routeMap = {
  super_admin: '/admin',
  operador: '/operador',
  empresa_admin: '/panel',
  empresa_rrhh: '/panel',
  empresa_viewer: '/panel',
  empleado: '/empleado',
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  // Recuperación de contraseña
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotStep, setForgotStep] = useState('email') // email | reset | done
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [forgotError, setForgotError] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  // 2FA
  const [twoFAStep, setTwoFAStep] = useState(false)
  const [tempToken, setTempToken] = useState('')
  const [twoFACode, setTwoFACode] = useState('')
  const { login, login2FA } = useAuth()
  const navigate = useNavigate()

  const handleSocial = (provider) => {
    alert(`Inicio de sesión con ${provider} próximamente disponible`)
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    setForgotError('')
    setForgotLoading(true)
    try {
      const res = await api.post('/auth/forgot-password', { email: forgotEmail })
      if (res.data.resetToken) {
        setResetToken(res.data.resetToken)
      }
      setForgotStep('reset')
    } catch (err) {
      setForgotError(err.response?.data?.error || 'Error al solicitar recuperación')
    } finally {
      setForgotLoading(false)
    }
  }

  const handleResetSubmit = async (e) => {
    e.preventDefault()
    setForgotError('')
    setForgotLoading(true)
    try {
      await api.post('/auth/reset-password', { token: resetToken, newPassword })
      setForgotStep('done')
    } catch (err) {
      setForgotError(err.response?.data?.error || 'Error al restablecer la contraseña')
    } finally {
      setForgotLoading(false)
    }
  }

  const closeForgot = () => {
    setShowForgot(false)
    setForgotStep('email')
    setForgotEmail('')
    setResetToken('')
    setNewPassword('')
    setForgotError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await login(email, password)
      if (result.requires2FA) {
        setTempToken(result.tempToken)
        setTwoFAStep(true)
        return
      }
      navigate(routeMap[result.role] || '/')
    } catch (err) {
      setError(err.response?.data?.error || 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  const handle2FASubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login2FA(tempToken, twoFACode)
      navigate(routeMap[user.role] || '/')
    } catch (err) {
      setError(err.response?.data?.error || 'Código incorrecto')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg-shapes">
        <div className="auth-shape auth-shape-1"></div>
        <div className="auth-shape auth-shape-2"></div>
        <div className="auth-shape auth-shape-3"></div>
      </div>

      <div className="auth-container">
        <div className="auth-left">
          <div className="auth-left-content">
            <Link to="/" className="auth-logo"><img src="/img/logo.svg" alt="SueldoAlDía" className="auth-logo-img" /></Link>
            <h1>Bienvenido de nuevo</h1>
            <p className="auth-left-desc">
              Accede a tu panel de control para gestionar adelantos de nómina, revisar reportes y administrar a tus empleados.
            </p>
            <div className="auth-testimonial">
              <div className="atest-avatars">
                <div className="atest-avatar" style={{ background: '#f97316' }}>M</div>
                <div className="atest-avatar" style={{ background: '#10b981' }}>C</div>
                <div className="atest-avatar" style={{ background: '#8b5cf6' }}>A</div>
              </div>
              <p>&ldquo;En 3 meses redujimos la rotación un 30% gracias a SueldoAlDía&rdquo;</p>
              <span className="atest-name">— María G., RRHH TechSolutions</span>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-card">
            <div className="auth-card-header">
              <h2>{twoFAStep ? 'Verificación en dos pasos' : 'Iniciar sesión'}</h2>
              <p className="auth-sub">{twoFAStep ? 'Ingresa el código de tu app de autenticación' : 'Ingresa tus credenciales para continuar'}</p>
            </div>
            {error && <div className="auth-error">{error}</div>}
            {twoFAStep ? (
            <form className="auth-form" onSubmit={handle2FASubmit}>
              <div className="auth-field">
                <label htmlFor="twofa-code">
                  <span className="material-symbols-outlined field-icon">pin</span>
                  Código de verificación
                </label>
                <div className="input-wrap">
                  <input
                    id="twofa-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="123456"
                    style={{ letterSpacing: 6, textAlign: 'center', fontWeight: 700, fontSize: '1.1rem' }}
                    value={twoFACode}
                    onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    autoFocus
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-auth" disabled={loading || twoFACode.length !== 6}>
                <span className="material-symbols-outlined btn-icon">verified_user</span>
                {loading ? 'Verificando...' : 'Verificar y entrar'}
              </button>
              <button type="button" className="btn btn-outline btn-auth" onClick={() => { setTwoFAStep(false); setTwoFACode(''); setTempToken('') }}>
                Volver al inicio de sesión
              </button>
            </form>
            ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="email">
                  <span className="material-symbols-outlined field-icon">mail</span>
                  Correo electrónico
                </label>
                <div className="input-wrap">
                  <input id="email" type="email" placeholder="tu@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="password">
                  <span className="material-symbols-outlined field-icon">lock</span>
                  Contraseña
                </label>
                <div className="input-wrap">
                  <input id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  <button type="button" className="input-toggle" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShowPassword(s => !s)}>
                    <span className="material-symbols-outlined">{showPassword ? 'visibility' : 'visibility_off'}</span>
                  </button>
                </div>
              </div>
              <div className="auth-options">
                <label className="auth-remember">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  <span>Recordarme</span>
                </label>
                <a href="#" className="auth-forgot" onClick={(e) => { e.preventDefault(); setShowForgot(true) }}>¿Olvidaste tu contraseña?</a>
              </div>
              <button type="submit" className="btn btn-primary btn-auth" disabled={loading}>
                <span className="material-symbols-outlined btn-icon">login</span>
                {loading ? 'Entrando...' : 'Entrar al panel'}
              </button>
            </form>
            )}
            <div className="auth-divider">
              <span>o continúa con</span>
            </div>
            <div className="auth-social">
              <button type="button" className="auth-social-btn btn-google" onClick={() => handleSocial('Google')}>
                <svg viewBox="0 0 48 48" width="16" height="16"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.54 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.77.87 7.35 2.56 10.56l7.98-5.97z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 5.97C6.51 42.62 14.62 48 24 48z"/></svg>
                Google
              </button>
              <button type="button" className="auth-social-btn btn-linkedin" onClick={() => handleSocial('LinkedIn')}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                LinkedIn
              </button>
            </div>
            <p className="auth-footer">
              ¿No tienes cuenta? <Link to="/registro">Regístrate aquí</Link>
            </p>
            <p className="auth-footer" style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #fed7aa' }}>
              <Link to="/login/biometric" style={{ color: '#f97316', fontWeight: 600 }}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px', verticalAlign: 'middle', marginRight: '4px' }}>fingerprint</span>
                Iniciar con biometría
              </Link>
            </p>
          </div>
        </div>
      </div>

      {showForgot && (
        <div className="modal-overlay" onClick={closeForgot}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Recuperar contraseña</h2>
            {forgotError && <div className="auth-error">{forgotError}</div>}
            {forgotStep === 'done' ? (
              <>
                <p className="auth-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ color: '#16a34a' }}>check_circle</span>
                  Tu contraseña fue restablecida. Ya puedes iniciar sesión.
                </p>
                <button type="button" className="btn btn-primary btn-auth" onClick={closeForgot}>Ir a iniciar sesión</button>
              </>
            ) : forgotStep === 'reset' ? (
              <form className="auth-form" onSubmit={handleResetSubmit}>
                <p className="auth-sub">Verificación aceptada. Define tu nueva contraseña.</p>
                <div className="auth-field">
                  <label htmlFor="new-password">
                    <span className="material-symbols-outlined field-icon">lock_reset</span>
                    Nueva contraseña
                  </label>
                  <div className="input-wrap">
                    <input id="new-password" type="password" placeholder="Mínimo 6 caracteres" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-auth" disabled={forgotLoading}>
                  {forgotLoading ? 'Guardando...' : 'Restablecer contraseña'}
                </button>
                <button type="button" className="btn btn-outline btn-auth" onClick={closeForgot}>Cancelar</button>
              </form>
            ) : (
              <form className="auth-form" onSubmit={handleForgotSubmit}>
                <p className="auth-sub">Ingresa tu correo para verificar tu identidad.</p>
                <div className="auth-field">
                  <label htmlFor="forgot-email">
                    <span className="material-symbols-outlined field-icon">mail</span>
                    Correo electrónico
                  </label>
                  <div className="input-wrap">
                    <input id="forgot-email" type="email" placeholder="tu@empresa.com" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} required />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-auth" disabled={forgotLoading}>
                  {forgotLoading ? 'Verificando...' : 'Continuar'}
                </button>
                <button type="button" className="btn btn-outline btn-auth" onClick={closeForgot}>Cancelar</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Login
