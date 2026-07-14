import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

export default function AdminSeguridadPoliticas() {
  const [policies, setPolicies] = useState({
    enforce2FA: false,
    minPasswordLength: 8,
    sessionTimeoutHours: 24,
    maxLoginAttempts: 5,
    ipWhitelist: '',
    blockedIps: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchPolicies()
  }, [])

  async function fetchPolicies() {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get('/admin/security/policies')
      setPolicies({
        enforce2FA: res.data.enforce2FA ?? false,
        minPasswordLength: res.data.minPasswordLength ?? 8,
        sessionTimeoutHours: res.data.sessionTimeoutHours ?? 24,
        maxLoginAttempts: res.data.maxLoginAttempts ?? 5,
        ipWhitelist: Array.isArray(res.data.ipWhitelist)
          ? res.data.ipWhitelist.join(', ')
          : res.data.ipWhitelist ?? '',
        blockedIps: Array.isArray(res.data.blockedIps)
          ? res.data.blockedIps.join(', ')
          : res.data.blockedIps ?? ''
      })
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar las políticas de seguridad')
    } finally {
      setLoading(false)
    }
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setPolicies(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  async function handleSave(e) {
    e.preventDefault()
    try {
      setSaving(true)
      const payload = {
        enforce2FA: policies.enforce2FA,
        minPasswordLength: Number(policies.minPasswordLength),
        sessionTimeoutHours: Number(policies.sessionTimeoutHours),
        maxLoginAttempts: Number(policies.maxLoginAttempts),
        ipWhitelist: policies.ipWhitelist
          .split(',')
          .map(ip => ip.trim())
          .filter(Boolean),
        blockedIps: policies.blockedIps
          .split(',')
          .map(ip => ip.trim())
          .filter(Boolean)
      }
      await api.put('/admin/security/policies', payload)
      Toast.success('Políticas de seguridad actualizadas correctamente')
    } catch (err) {
      Toast.error(err.response?.data?.message || 'Error al guardar las políticas')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="dash-page-loading">
        <span className="material-symbols-outlined">hourglass_empty</span>
        <p>Cargando políticas de seguridad...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dash-page-error">
        <span className="material-symbols-outlined">error</span>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={fetchPolicies}>
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>
            <span className="material-symbols-outlined">shield</span>
            Políticas de Seguridad Globales
          </h1>
          <p>Configura las políticas de seguridad para toda la plataforma</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="dash-card">
        <div className="admin-security-form">
          <div className="admin-security-section">
            <h3>
              <span className="material-symbols-outlined">lock</span>
              Autenticación
            </h3>

            <div className="form-group">
              <label className="form-toggle-label">
                <input
                  type="checkbox"
                  name="enforce2FA"
                  checked={policies.enforce2FA}
                  onChange={handleChange}
                />
                <span className="toggle-slider"></span>
                <div>
                  <strong>Autenticación en dos pasos (2FA)</strong>
                  <p>Requiere que todos los usuarios configuren 2FA para iniciar sesión</p>
                </div>
              </label>
            </div>

            <div className="form-group">
              <label htmlFor="maxLoginAttempts">
                <span className="material-symbols-outlined">warning</span>
                Intentos máximos de inicio de sesión
              </label>
              <input
                id="maxLoginAttempts"
                type="number"
                name="maxLoginAttempts"
                value={policies.maxLoginAttempts}
                onChange={handleChange}
                min="1"
                max="20"
              />
            </div>
          </div>

          <div className="admin-security-section">
            <h3>
              <span className="material-symbols-outlined">password</span>
              Contraseñas
            </h3>

            <div className="form-group">
              <label htmlFor="minPasswordLength">
                <span className="material-symbols-outlined">straighten</span>
                Longitud mínima de contraseña
              </label>
              <input
                id="minPasswordLength"
                type="number"
                name="minPasswordLength"
                value={policies.minPasswordLength}
                onChange={handleChange}
                min="6"
                max="64"
              />
            </div>
          </div>

          <div className="admin-security-section">
            <h3>
              <span className="material-symbols-outlined">schedule</span>
              Sesiones
            </h3>

            <div className="form-group">
              <label htmlFor="sessionTimeoutHours">
                <span className="material-symbols-outlined">timer</span>
                Tiempo de expiración de sesión (horas)
              </label>
              <input
                id="sessionTimeoutHours"
                type="number"
                name="sessionTimeoutHours"
                value={policies.sessionTimeoutHours}
                onChange={handleChange}
                min="1"
                max="720"
              />
            </div>
          </div>

          <div className="admin-security-section">
            <h3>
              <span className="material-symbols-outlined">dns</span>
              Control de IP
            </h3>

            <div className="form-group">
              <label htmlFor="ipWhitelist">
                <span className="material-symbols-outlined">check_circle</span>
                Lista blanca de IPs
              </label>
              <textarea
                id="ipWhitelist"
                name="ipWhitelist"
                value={policies.ipWhitelist}
                onChange={handleChange}
                rows="3"
                placeholder="192.168.1.1, 10.0.0.1, 172.16.0.0/12"
              />
              <span className="form-hint">Separadas por comas. Solo estas IPs podrán acceder.</span>
            </div>

            <div className="form-group">
              <label htmlFor="blockedIps">
                <span className="material-symbols-outlined">block</span>
                IPs bloqueadas
              </label>
              <textarea
                id="blockedIps"
                name="blockedIps"
                value={policies.blockedIps}
                onChange={handleChange}
                rows="3"
                placeholder="203.0.113.50, 198.51.100.0/24"
              />
              <span className="form-hint">Separadas por comas. Estas IPs estarán bloqueadas.</span>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              <span className="material-symbols-outlined">
                {saving ? 'sync' : 'save'}
              </span>
              {saving ? 'Guardando...' : 'Guardar Políticas'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={fetchPolicies}
              disabled={saving}
            >
              <span className="material-symbols-outlined">restart_alt</span>
              Restablecer
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
