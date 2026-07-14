import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

/**
 * Componente que maneja el flujo de onboarding según el estado del usuario
 * 
 * FLUJO EMPLEADO:
 * 1. Registro → Verificar si tiene KYC
 * 2. Si no tiene KYC → Redirigir a /kyc/empleado
 * 3. Si KYC pendiente/en_revisión → Mostrar mensaje de espera
 * 4. Si KYC aprobado y no tiene empresa → Redirigir a /buscar-empresa
 * 5. Si KYC aprobado y tiene empresa → Permitir acceso a /empleado
 * 
 * FLUJO EMPRESA:
 * 1. Registro → Verificar si tiene KYC
 * 2. Si no tiene KYC → Redirigir a /panel/kyc
 * 3. Si KYC pendiente/en_revisión → Mostrar mensaje de espera
 * 4. Si KYC aprobado → Permitir acceso a /panel
 */
function OnboardingGuard({ children, requiredFor = 'employee' }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [checking, setChecking] = useState(true)
  const [kycStatus, setKycStatus] = useState(null)
  const [hasCompany, setHasCompany] = useState(false)

  useEffect(() => {
    checkOnboardingStatus()
  }, [user])

  const checkOnboardingStatus = async () => {
    if (!user) {
      setChecking(false)
      return
    }

    try {
      // Para empleados
      if (requiredFor === 'employee' && user.role === 'empleado') {
        // Verificar KYC
        const kycRes = await api.get('/kyc/employee')
        const kyc = kycRes.data

        setKycStatus(kyc.status || 'not_started')

        // Si no ha empezado KYC, redirigir
        if (!kyc.status || kyc.status === 'not_started') {
          if (location.pathname !== '/kyc/empleado') {
            navigate('/kyc/empleado')
            return
          }
        }

        // Si KYC está rechazado, redirigir
        if (kyc.status === 'rejected') {
          if (location.pathname !== '/kyc/empleado') {
            navigate('/kyc/empleado')
            return
          }
        }

        // Si KYC está aprobado, verificar si tiene empresa
        if (kyc.status === 'approved') {
          setHasCompany(!!user.companyId)

          // Si no tiene empresa y no está en buscar-empresa, redirigir
          if (!user.companyId && location.pathname !== '/buscar-empresa') {
            navigate('/buscar-empresa')
            return
          }
        }
      }

      // Para empresas
      if (requiredFor === 'company' && ['empresa_admin', 'empresa_rrhh', 'empresa_viewer'].includes(user.role)) {
        // Verificar KYC de empresa
        const kycRes = await api.get('/kyc/company')
        const kyc = kycRes.data

        setKycStatus(kyc.status || 'not_started')

        // Si no ha empezado KYC, redirigir
        if (!kyc.status || kyc.status === 'not_started') {
          if (location.pathname !== '/panel/kyc') {
            navigate('/panel/kyc')
            return
          }
        }

        // Si KYC está rechazado, redirigir
        if (kyc.status === 'rejected') {
          if (location.pathname !== '/panel/kyc') {
            navigate('/panel/kyc')
            return
          }
        }
      }
    } catch (err) {
      console.error('Error al verificar onboarding:', err)
    } finally {
      setChecking(false)
    }
  }

  if (checking) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="loading-spinner" style={{ margin: '0 auto 1rem' }}></div>
          <p style={{ color: '#9a3412', fontSize: '0.95rem' }}>Verificando tu cuenta...</p>
        </div>
      </div>
    )
  }

  // Si está en estado de espera (pending o in_review), mostrar mensaje
  if ((kycStatus === 'pending' || kycStatus === 'in_review') && 
      ((requiredFor === 'employee' && location.pathname === '/empleado') ||
       (requiredFor === 'company' && location.pathname.startsWith('/panel')))) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)',
        padding: '2rem 1rem',
      }}>
        <div style={{
          background: 'white',
          borderRadius: 16,
          padding: '3rem 2rem',
          maxWidth: 500,
          textAlign: 'center',
          boxShadow: '0 12px 48px rgba(0,0,0,0.12)',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#f59e0b', display: 'block', marginBottom: '1rem' }}>
            pending
          </span>
          <h2 style={{ color: '#7c2d12', marginBottom: '0.5rem' }}>Verificación en Proceso</h2>
          <p style={{ color: '#9a3412', marginBottom: '1.5rem' }}>
            Estamos revisando tu información. Te notificaremos cuando tu cuenta esté lista.
          </p>
          <button
            className="btn btn-outline"
            onClick={() => navigate(requiredFor === 'employee' ? '/kyc/empleado' : '/panel/kyc')}
          >
            Ver estado de verificación
          </button>
        </div>
      </div>
    )
  }

  // Si empleado tiene KYC aprobado pero no tiene empresa
  if (requiredFor === 'employee' && kycStatus === 'approved' && !hasCompany && location.pathname === '/empleado') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)',
        padding: '2rem 1rem',
      }}>
        <div style={{
          background: 'white',
          borderRadius: 16,
          padding: '3rem 2rem',
          maxWidth: 500,
          textAlign: 'center',
          boxShadow: '0 12px 48px rgba(0,0,0,0.12)',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#3b82f6', display: 'block', marginBottom: '1rem' }}>
            business
          </span>
          <h2 style={{ color: '#7c2d12', marginBottom: '0.5rem' }}>Busca tu Empresa</h2>
          <p style={{ color: '#9a3412', marginBottom: '1.5rem' }}>
            Tu verificación está completa. Ahora busca y solicita vincularte a tu empresa para acceder a los adelantos.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/buscar-empresa')}
          >
            <span className="material-symbols-outlined">search</span>
            Buscar mi empresa
          </button>
        </div>
      </div>
    )
  }

  // Todo está bien, renderizar contenido
  return children
}

export default OnboardingGuard
