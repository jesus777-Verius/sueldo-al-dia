import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const FLAG_DEFINITIONS = [
  {
    key: 'biometricLogin',
    label: 'Login Biométrico',
    description: 'Permite a los usuarios autenticarse mediante huella dactilar o reconocimiento facial.',
    icon: 'fingerprint'
  },
  {
    key: 'employeeSelfService',
    label: 'Self-Service del Empleado',
    description: 'Habilita que los empleados puedan gestionar sus propios datos y solicitudes sin intervención de RRHH.',
    icon: 'self_improvement'
  },
  {
    key: 'autoSettlement',
    label: 'Liquidación Automática',
    description: 'Procesa liquidaciones de forma automática al cierre del período de planilla.',
    icon: 'autorenew'
  },
  {
    key: 'advancedReports',
    label: 'Reportes Avanzados',
    description: 'Activa reportes analíticos avanzados con gráficas, exportación PDF y métricas detalladas.',
    icon: 'analytics'
  },
  {
    key: 'bulkOperations',
    label: 'Operaciones Masivas',
    description: 'Permite realizar acciones en lote sobre múltiples empleados o transacciones simultáneamente.',
    icon: 'playlist_add'
  },
  {
    key: 'apiAccess',
    label: 'Acceso API Externa',
    description: 'Habilita el acceso a la API pública para integraciones de terceros con autenticación por tokens.',
    icon: 'api'
  }
]

function AdminFeatureFlags() {
  const [flags, setFlags] = useState({})
  const [original, setOriginal] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const fetchFlags = () => {
    setError('')
    setLoading(true)
    api.get('/admin/feature-flags')
      .then(res => {
        const data = res.data.flags || res.data || {}
        setFlags(data)
        setOriginal(data)
      })
      .catch(err => {
        const msg = err.response?.data?.error || 'No se pudieron cargar los feature flags.'
        setError(msg)
        setToast({ type: 'error', msg })
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchFlags() }, [])

  const toggleFlag = (key) => {
    setFlags(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const hasChanges = JSON.stringify(flags) !== JSON.stringify(original)

  const handleSave = () => {
    setSaving(true)
    api.put('/admin/feature-flags', { flags })
      .then(() => {
        setOriginal({ ...flags })
        setToast({ type: 'success', msg: 'Feature flags actualizados correctamente.' })
      })
      .catch(err => {
        const msg = err.response?.data?.error || 'Error al guardar los feature flags.'
        setToast({ type: 'error', msg })
        setFlags({ ...original })
      })
      .finally(() => setSaving(false))
  }

  const handleReset = () => {
    setFlags({ ...original })
  }

  const activeCount = Object.values(flags).filter(Boolean).length
  const totalFlags = FLAG_DEFINITIONS.length

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.msg} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1>Gestión de Feature Flags</h1>
          <p className="dash-page-sub">Activa o desactiva funcionalidades de la plataforma de forma dinámica</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-outline btn-sm" onClick={fetchFlags} disabled={loading || saving}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, animation: loading ? 'spin 1s linear infinite' : 'none' }}>refresh</span>
            Recargar
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleSave}
            disabled={saving || !hasChanges}
            style={{ opacity: hasChanges ? 1 : 0.5 }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{saving ? 'progress_activity' : 'save'}</span>
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem' }}>
          {error}{' '}
          <button className="btn btn-sm btn-outline" style={{ marginLeft: 8, borderColor: '#dc2626', color: '#dc2626' }} onClick={fetchFlags}>Reintentar</button>
        </div>
      )}

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 20 }}>
        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#7c3aed' }}>flag</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>Total Flags</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#1f2937' }}>{totalFlags}</div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#16a34a' }}>check_circle</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>Activos</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#16a34a' }}>{activeCount}</div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#6b7280' }}>cancel</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>Inactivos</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#6b7280' }}>{totalFlags - activeCount}</div>
          </div>
        </div>

        {hasChanges && (
          <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14, background: '#fffbeb', border: '1px solid #fde68a' }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#d97706' }}>edit_note</span>
            </div>
            <div>
              <div style={{ fontSize: 13, color: '#92400e' }}>Cambios pendientes</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#92400e' }}>Hay cambios sin guardar</div>
            </div>
          </div>
        )}
      </div>

      {/* Feature Flags List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="dash-card" style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: 28, animation: 'spin 1.2s linear infinite' }}>progress_activity</span>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {FLAG_DEFINITIONS.map(flagDef => {
            const isActive = !!flags[flagDef.key]
            const changed = flags[flagDef.key] !== original[flagDef.key]
            return (
              <div
                key={flagDef.key}
                className="dash-card"
                style={{
                  padding: '20px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 20,
                  border: changed ? '2px solid #fde68a' : '1px solid #ffedd5',
                  background: changed ? '#fffbeb' : '#fff',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: isActive ? '#dcfce7' : '#f3f4f6',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, transition: 'background 0.2s'
                }}>
                  <span className="material-symbols-outlined" style={{
                    color: isActive ? '#16a34a' : '#9ca3af',
                    fontSize: 26, transition: 'color 0.2s'
                  }}>
                    {flagDef.icon}
                  </span>
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 16, fontWeight: 700, color: '#431407' }}>{flagDef.label}</span>
                    {changed && (
                      <span className="status-badge" style={{ background: '#fef3c7', color: '#92400e', fontSize: 11 }}>Modificado</span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: '#9a3412', lineHeight: 1.4 }}>{flagDef.description}</div>
                  <div style={{ fontSize: 11, color: '#c2410c', fontFamily: 'monospace', marginTop: 4 }}>{flagDef.key}</div>
                </div>

                <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    fontSize: 13, fontWeight: 600,
                    color: isActive ? '#16a34a' : '#6b7280',
                    minWidth: 50, textAlign: 'right'
                  }}>
                    {isActive ? 'ON' : 'OFF'}
                  </span>
                  <button
                    onClick={() => toggleFlag(flagDef.key)}
                    style={{
                      width: 56, height: 30, borderRadius: 15, border: 'none', cursor: 'pointer',
                      background: isActive ? '#16a34a' : '#d1d5db',
                      position: 'relative', transition: 'background 0.3s', padding: 0,
                      outline: 'none'
                    }}
                    aria-label={`Toggle ${flagDef.label}`}
                  >
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%', background: '#fff',
                      position: 'absolute', top: 3,
                      left: isActive ? 29 : 3,
                      transition: 'left 0.3s',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.15)'
                    }} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Save Footer */}
      {hasChanges && (
        <div style={{
          position: 'sticky', bottom: 0, left: 0, right: 0,
          background: '#fff', borderTop: '2px solid #fde68a',
          padding: '16px 24px', display: 'flex', justifyContent: 'flex-end', gap: 12,
          marginTop: 20, borderRadius: '0 0 16px 16px',
          boxShadow: '0 -4px 12px rgba(249,115,22,0.1)'
        }}>
          <button className="btn btn-outline btn-sm" onClick={handleReset} disabled={saving}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>restart_alt</span>
            Descartar
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{saving ? 'progress_activity' : 'save'}</span>
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

export default AdminFeatureFlags
