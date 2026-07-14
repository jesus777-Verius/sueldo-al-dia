import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'

const allPermissions = [
  { id: 'tablero', label: 'Tablero', icon: 'dashboard', path: '/panel' },
  { id: 'notificaciones', label: 'Notificaciones', icon: 'notifications', path: '/panel/notificaciones' },
  { id: 'empleados', label: 'Empleados', icon: 'groups', path: '/panel/empleados' },
  { id: 'departamentos', label: 'Departamentos', icon: 'business', path: '/panel/departamentos' },
  { id: 'usuarios', label: 'Usuarios', icon: 'manage_accounts', path: '/panel/usuarios' },
  { id: 'finanzas', label: 'Finanzas', icon: 'payments', path: '/panel/finanzas' },
  { id: 'fondo', label: 'Fondo de Garantía', icon: 'account_balance', path: '/panel/fondo' },
  { id: 'reportes', label: 'Reportes', icon: 'bar_chart', path: '/panel/reportes' },
  { id: 'integraciones', label: 'Integraciones', icon: 'link', path: '/panel/integraciones' },
  { id: 'pagos', label: 'Métodos de Pago', icon: 'credit_card', path: '/panel/pagos' },
  { id: 'contrato', label: 'Convenio', icon: 'description', path: '/panel/contrato' },
  { id: 'soporte', label: 'Soporte', icon: 'support_agent', path: '/panel/soporte' },
  { id: 'auditoria', label: 'Auditoría', icon: 'security', path: '/panel/auditoria' },
]

const defaultPermissions = {
  empresa_admin: allPermissions.map(p => p.id), // Todos los permisos
  empresa_rrhh: ['tablero', 'notificaciones', 'empleados', 'departamentos', 'reportes', 'soporte'],
  empresa_viewer: ['tablero', 'notificaciones', 'reportes'],
}

function ConfiguracionRoles() {
  const { user } = useAuth()
  const [permissions, setPermissions] = useState(defaultPermissions)
  const [saved, setSaved] = useState(false)
  const [activeRole, setActiveRole] = useState('empresa_rrhh')

  // Verificar que solo empresa_admin puede acceder
  useEffect(() => {
    if (user?.role !== 'empresa_admin') {
      window.location.href = '/panel'
    }
  }, [user])

  const togglePermission = (role, permissionId) => {
    setPermissions(prev => ({
      ...prev,
      [role]: prev[role].includes(permissionId)
        ? prev[role].filter(p => p !== permissionId)
        : [...prev[role], permissionId]
    }))
  }

  const handleSave = () => {
    // Aquí se guardaría en localStorage o backend
    localStorage.setItem('customRolePermissions', JSON.stringify(permissions))
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const resetDefaults = () => {
    setPermissions(defaultPermissions)
  }

  const roles = [
    { value: 'empresa_rrhh', label: 'RRHH', color: '#059669', icon: 'badge' },
    { value: 'empresa_viewer', label: 'Visualizador', color: '#7c3aed', icon: 'visibility' },
  ]

  return (
    <div>
      <div className="dash-page-header">
        <h1>Configuración de Roles y Permisos</h1>
        <p className="dash-page-sub">Define qué puede ver y hacer cada rol en tu empresa</p>
      </div>

      {saved && (
        <div className="alert alert-success" style={{
          background: '#f0fdf4',
          color: '#065f46',
          border: '1.5px solid #d1fae5',
          padding: '14px 18px',
          borderRadius: '14px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <span className="material-symbols-outlined">check_circle</span>
          Permisos guardados correctamente
        </div>
      )}

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Selecciona el rol a configurar</h2>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {roles.map(role => (
            <button
              key={role.value}
              onClick={() => setActiveRole(role.value)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '14px 20px',
                border: activeRole === role.value ? `2px solid ${role.color}` : '2px solid #e7e5e4',
                background: activeRole === role.value ? `${role.color}10` : 'white',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                fontWeight: 600,
                fontSize: '0.95rem',
                color: activeRole === role.value ? role.color : '#7c2d12'
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '22px', color: role.color }}>
                {role.icon}
              </span>
              {role.label}
            </button>
          ))}
        </div>

        <div style={{
          background: '#fff7ed',
          border: '1px solid #ffedd5',
          borderRadius: '12px',
          padding: '16px 20px',
          marginBottom: '24px'
        }}>
          <p style={{ fontSize: '0.88rem', color: '#9a3412', margin: 0 }}>
            <strong>Nota:</strong> El rol <strong>Administrador</strong> siempre tiene acceso completo y no se puede modificar. 
            Los cambios solo afectan a los roles RRHH y Visualizador.
          </p>
        </div>

        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#431407', marginBottom: '16px' }}>
          Permisos para: {roles.find(r => r.value === activeRole)?.label}
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
          {allPermissions.map(permission => {
            const isActive = permissions[activeRole].includes(permission.id)
            
            return (
              <div
                key={permission.id}
                onClick={() => togglePermission(activeRole, permission.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '16px 18px',
                  border: isActive ? '2px solid #f97316' : '2px solid #e7e5e4',
                  background: isActive ? '#fff7ed' : 'white',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '6px',
                  border: isActive ? '2px solid #f97316' : '2px solid #d6d3d1',
                  background: isActive ? '#f97316' : 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.2s'
                }}>
                  {isActive && (
                    <span className="material-symbols-outlined" style={{ fontSize: '16px', color: 'white' }}>
                      check
                    </span>
                  )}
                </div>
                
                <span className="material-symbols-outlined" style={{ 
                  fontSize: '22px', 
                  color: isActive ? '#f97316' : '#9a3412',
                  flexShrink: 0
                }}>
                  {permission.icon}
                </span>
                
                <span style={{ 
                  fontSize: '0.9rem', 
                  fontWeight: 600, 
                  color: isActive ? '#431407' : '#7c2d12',
                  flex: 1
                }}>
                  {permission.label}
                </span>
              </div>
            )
          })}
        </div>

        <div style={{ 
          marginTop: '32px', 
          paddingTop: '24px', 
          borderTop: '1px solid #ffedd5',
          display: 'flex',
          gap: '12px',
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={resetDefaults}
            className="btn"
            style={{
              background: 'white',
              color: '#7c2d12',
              border: '2px solid #e7e5e4',
              padding: '12px 24px',
              borderRadius: '10px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Restaurar valores por defecto
          </button>
          
          <button
            onClick={handleSave}
            className="btn btn-primary"
            style={{
              background: 'linear-gradient(135deg, #f97316, #fb923c)',
              color: 'white',
              border: 'none',
              padding: '12px 32px',
              borderRadius: '10px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 16px rgba(249, 115, 22, 0.3)'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px', marginRight: '8px' }}>
              save
            </span>
            Guardar cambios
          </button>
        </div>
      </div>

      <div className="dash-card" style={{ marginTop: '24px' }}>
        <div className="dash-card-header">
          <h2>Vista previa de permisos</h2>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {roles.map(role => (
            <div key={role.value} style={{
              background: `${role.color}08`,
              border: `1px solid ${role.color}30`,
              borderRadius: '12px',
              padding: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '24px', color: role.color }}>
                  {role.icon}
                </span>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: role.color, margin: 0 }}>
                  {role.label}
                </h3>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {permissions[role.value].map(permId => {
                  const perm = allPermissions.find(p => p.id === permId)
                  return (
                    <div key={permId} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.85rem',
                      color: '#7c2d12'
                    }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '16px', color: role.color }}>
                        check_circle
                      </span>
                      {perm?.label}
                    </div>
                  )
                })}
              </div>
              
              <p style={{ 
                marginTop: '12px', 
                fontSize: '0.8rem', 
                color: '#9a3412',
                fontWeight: 600 
              }}>
                Total: {permissions[role.value].length} permisos
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ConfiguracionRoles
