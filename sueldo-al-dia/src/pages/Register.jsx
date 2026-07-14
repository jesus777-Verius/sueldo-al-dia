import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', companyName: '', rif: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [accountType, setAccountType] = useState('empresa')
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSocial = (provider) => {
    alert(`Registro con ${provider} próximamente disponible`)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirm) {
      setError('Las contraseñas no coinciden')
      return
    }

    setLoading(true)
    try {
      const user = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        companyName: accountType === 'empresa' ? (form.companyName || undefined) : undefined,
        rif: accountType === 'empresa' ? (form.rif || undefined) : undefined,
      })
      const routeMap = {
        super_admin: '/admin',
        operador: '/operador',
        empresa_admin: '/panel',
        empresa_rrhh: '/panel',
        empresa_viewer: '/panel',
        empleado: '/empleado',
      }
      navigate(routeMap[user.role] || '/')
    } catch (err) {
      setError(err.response?.data?.error || 'Error al registrarse')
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
            <h1>Únete a SueldoAlDía</h1>
            <p className="auth-left-desc">
              Ofrece adelantos de nómina bajo demanda a tus empleados. Reduce la rotación, mejora el bienestar financiero y aumenta la productividad.
            </p>
            <div className="auth-testimonial">
              <div className="atest-avatars">
                <div className="atest-avatar" style={{ background: '#f97316' }}>M</div>
                <div className="atest-avatar" style={{ background: '#10b981' }}>C</div>
                <div className="atest-avatar" style={{ background: '#8b5cf6' }}>A</div>
              </div>
              <p>&ldquo;Implementamos SueldoAlDía en 2 semanas. Nuestros empleados están encantados.&rdquo;</p>
              <span className="atest-name">— Carlos R., Director RRHH InnovaCorp</span>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-card">
            <div className="auth-card-header">
              <h2>Crear cuenta</h2>
              <p className="auth-sub">Regístrate como empresa o empleado</p>
            </div>
            {error && <div className="auth-error">{error}</div>}
            <div className="auth-options" style={{ gap: '0.75rem', marginBottom: '0.5rem' }}>
              <button
                type="button"
                className={`btn ${accountType === 'empresa' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1 }}
                onClick={() => setAccountType('empresa')}
              >
                Soy Empresa
              </button>
              <button
                type="button"
                className={`btn ${accountType === 'empleado' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1 }}
                onClick={() => setAccountType('empleado')}
              >
                Soy Empleado
              </button>
            </div>
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="fullname">
                  <span className="material-symbols-outlined field-icon">person</span>
                  Nombre completo
                </label>
                <div className="input-wrap">
                  <input id="fullname" name="name" type="text" placeholder="Tu nombre" value={form.name} onChange={handleChange} required />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="reg-email">
                  <span className="material-symbols-outlined field-icon">mail</span>
                  Correo electrónico
                </label>
                <div className="input-wrap">
                  <input id="reg-email" name="email" type="email" placeholder="tu@empresa.com" value={form.email} onChange={handleChange} required />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="reg-password">
                  <span className="material-symbols-outlined field-icon">lock</span>
                  Contraseña
                </label>
                <div className="input-wrap">
                  <input id="reg-password" name="password" type="password" placeholder="••••••••" value={form.password} onChange={handleChange} required />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="reg-confirm">
                  <span className="material-symbols-outlined field-icon">verified</span>
                  Confirmar contraseña
                </label>
                <div className="input-wrap">
                  <input id="reg-confirm" name="confirm" type="password" placeholder="••••••••" value={form.confirm} onChange={handleChange} required />
                </div>
              </div>
              {accountType === 'empresa' && (
                <>
                  <div className="auth-divider" style={{ margin: '0.5rem 0' }}>
                    <span>Datos de empresa</span>
                  </div>
                  <div className="auth-field">
                    <label htmlFor="companyName">
                      <span className="material-symbols-outlined field-icon">business</span>
                      Nombre de empresa
                    </label>
                    <div className="input-wrap">
                      <input id="companyName" name="companyName" type="text" placeholder="Tu empresa" value={form.companyName} onChange={handleChange} required />
                    </div>
                  </div>
                  <div className="auth-field">
                    <label htmlFor="rif">
                      <span className="material-symbols-outlined field-icon">badge</span>
                      RIF
                    </label>
                    <div className="input-wrap">
                      <input id="rif" name="rif" type="text" placeholder="J-12345678-9" value={form.rif} onChange={handleChange} required />
                    </div>
                  </div>
                </>
              )}
              <button type="submit" className="btn btn-primary btn-auth" disabled={loading}>
                <span className="material-symbols-outlined btn-icon">person_add</span>
                {loading ? 'Creando cuenta...' : 'Crear cuenta'}
              </button>
            </form>
            <div className="auth-divider">
              <span>o regístrate con</span>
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
              ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register
