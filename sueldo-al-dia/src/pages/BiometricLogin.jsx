import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import './BiometricLogin.css'

function BiometricLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')

  const isWebAuthnSupported = () => {
    return window.PublicKeyCredential !== undefined && navigator.credentials !== undefined
  }

  const handleBiometricLogin = async () => {
    if (!email) {
      setError('Ingresa tu email primero')
      return
    }

    if (!isWebAuthnSupported()) {
      setError('Tu navegador no soporta autenticación biométrica')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Simular challenge (en producción vendría del servidor)
      const challenge = new Uint8Array(32)
      crypto.getRandomValues(challenge)

      // Obtener credencial
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          timeout: 60000,
          userVerification: 'required',
        },
      })

      if (!assertion) {
        throw new Error('No se pudo obtener la credencial')
      }

      // Enviar al servidor
      const credentialData = {
        email,
        credentialId: btoa(String.fromCharCode(...new Uint8Array(assertion.rawId))),
        signature: btoa(String.fromCharCode(...new Uint8Array(assertion.response.signature))),
        authenticatorData: btoa(String.fromCharCode(...new Uint8Array(assertion.response.authenticatorData))),
        clientDataJSON: btoa(String.fromCharCode(...new Uint8Array(assertion.response.clientDataJSON))),
      }

      const response = await api.post('/biometric/verify', credentialData)

      if (response.data.token && response.data.user) {
        login(response.data.token, response.data.user)
        
        // Redirigir según rol
        const roleRoutes = {
          super_admin: '/admin',
          operador: '/operador',
          empresa_admin: '/panel',
          empresa_rrhh: '/panel',
          empresa_viewer: '/panel',
          empleado: '/empleado',
        }
        
        navigate(roleRoutes[response.data.user.role] || '/')
      }

    } catch (err) {
      console.error('Error en login biométrico:', err)
      
      if (err.name === 'NotAllowedError') {
        setError('Autenticación cancelada')
      } else if (err.response?.data?.error) {
        setError(err.response.data.error)
      } else {
        setError('Error al iniciar sesión. Verifica que tengas biometría configurada.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="biometric-login-page">
      <div className="biometric-login-card">
        <div className="login-header">
          <div className="logo">
            <span className="material-symbols-outlined">fingerprint</span>
          </div>
          <h1>Inicio de Sesión Biométrico</h1>
          <p>Ingresa de forma rápida y segura</p>
        </div>

        {error && (
          <div className="alert-error">
            <span className="material-symbols-outlined">error</span>
            <p>{error}</p>
          </div>
        )}

        <div className="login-form">
          <div className="form-group">
            <label>
              <span className="material-symbols-outlined">email</span>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              disabled={loading}
            />
          </div>

          <button
            className="btn-biometric-login"
            onClick={handleBiometricLogin}
            disabled={loading || !email}
          >
            <span className="material-symbols-outlined">fingerprint</span>
            {loading ? 'Verificando...' : 'Iniciar con Biometría'}
          </button>

          <button
            className="btn-back"
            onClick={() => navigate('/login')}
            disabled={loading}
          >
            Volver al login normal
          </button>
        </div>

        <div className="biometric-info">
          <div className="info-item">
            <span className="material-symbols-outlined">speed</span>
            <p>Acceso en segundos</p>
          </div>
          <div className="info-item">
            <span className="material-symbols-outlined">security</span>
            <p>100% seguro</p>
          </div>
          <div className="info-item">
            <span className="material-symbols-outlined">no_encryption</span>
            <p>Sin contraseñas</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BiometricLogin
