import { useState } from 'react'
import api from '../services/api'
import './BiometricSetup.css'

function BiometricSetup({ onSuccess, onCancel }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState('intro') // intro, registering, success

  // Verificar si el navegador soporta WebAuthn
  const isWebAuthnSupported = () => {
    return window.PublicKeyCredential !== undefined &&
           navigator.credentials !== undefined
  }

  const registerBiometric = async () => {
    if (!isWebAuthnSupported()) {
      setError('Tu navegador no soporta autenticación biométrica. Usa Chrome, Edge, Safari o Firefox.')
      return
    }

    setLoading(true)
    setError('')
    setStep('registering')

    try {
      // 1. Obtener challenge del servidor
      const challengeRes = await api.get('/biometric/challenge')
      const { challenge, user, rpName, rpId } = challengeRes.data

      // 2. Crear credencial usando WebAuthn
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge: Uint8Array.from(atob(challenge.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
          rp: {
            name: rpName,
            id: rpId === 'localhost' ? undefined : rpId,
          },
          user: {
            id: Uint8Array.from(user.id, c => c.charCodeAt(0)),
            name: user.name,
            displayName: user.displayName,
          },
          pubKeyCredParams: [
            { alg: -7, type: 'public-key' },  // ES256
            { alg: -257, type: 'public-key' }, // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform', // Usa biometría del dispositivo
            userVerification: 'required',
            requireResidentKey: false,
          },
          timeout: 60000,
          attestation: 'none',
        },
      })

      // 3. Enviar credencial al servidor
      const credentialData = {
        credentialId: btoa(String.fromCharCode(...new Uint8Array(credential.rawId))),
        publicKey: btoa(String.fromCharCode(...new Uint8Array(credential.response.getPublicKey()))),
        authenticatorData: btoa(String.fromCharCode(...new Uint8Array(credential.response.getAuthenticatorData()))),
      }

      await api.post('/biometric/register', credentialData)

      setStep('success')
      setTimeout(() => {
        if (onSuccess) onSuccess()
      }, 1500)

    } catch (err) {
      console.error('Error en registro biométrico:', err)
      
      if (err.name === 'NotAllowedError') {
        setError('Registro cancelado. Por favor intenta de nuevo.')
      } else if (err.name === 'NotSupportedError') {
        setError('Tu dispositivo no soporta biometría.')
      } else if (err.response?.data?.error) {
        setError(err.response.data.error)
      } else {
        setError('Error al configurar biometría. Verifica que tu dispositivo tenga huella o Face ID configurado.')
      }
      
      setStep('intro')
    } finally {
      setLoading(false)
    }
  }

  if (step === 'success') {
    return (
      <div className="biometric-setup">
        <div className="biometric-success">
          <div className="success-icon">
            <span className="material-symbols-outlined">check_circle</span>
          </div>
          <h2>¡Biometría configurada!</h2>
          <p>Ahora puedes iniciar sesión con tu huella o Face ID</p>
        </div>
      </div>
    )
  }

  return (
    <div className="biometric-setup">
      <div className="biometric-header">
        <h2>
          <span className="material-symbols-outlined">fingerprint</span>
          Configurar Biometría
        </h2>
        <p>Inicia sesión de forma rápida y segura con tu huella digital o Face ID</p>
      </div>

      {error && (
        <div className="biometric-alert error">
          <span className="material-symbols-outlined">error</span>
          <p>{error}</p>
        </div>
      )}

      {step === 'registering' && (
        <div className="biometric-registering">
          <div className="biometric-animation">
            <span className="material-symbols-outlined rotating">fingerprint</span>
          </div>
          <h3>Coloca tu dedo en el sensor</h3>
          <p>Sigue las instrucciones de tu dispositivo</p>
        </div>
      )}

      {step === 'intro' && (
        <>
          <div className="biometric-features">
            <div className="feature-item">
              <span className="material-symbols-outlined">speed</span>
              <h4>Acceso rápido</h4>
              <p>Inicia sesión en segundos</p>
            </div>
            <div className="feature-item">
              <span className="material-symbols-outlined">security</span>
              <h4>Más seguro</h4>
              <p>Tu huella es única</p>
            </div>
            <div className="feature-item">
              <span className="material-symbols-outlined">phonelink_lock</span>
              <h4>En tu dispositivo</h4>
              <p>Tus datos no salen de aquí</p>
            </div>
          </div>

          <div className="biometric-actions">
            <button 
              className="btn-cancel"
              onClick={onCancel}
              disabled={loading}
            >
              Cancelar
            </button>
            <button 
              className="btn-biometric"
              onClick={registerBiometric}
              disabled={loading}
            >
              <span className="material-symbols-outlined">fingerprint</span>
              {loading ? 'Configurando...' : 'Configurar ahora'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default BiometricSetup
