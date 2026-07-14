import { useState, useMemo } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import NotificationBell from '../../components/NotificationBell'

// Definición de permisos por rol
const rolePermissions = {
  empresa_admin: ['all'], // Tiene acceso a todo
  empresa_rrhh: [
    '/panel',
    '/panel/notificaciones',
    '/panel/empleados',
    '/panel/departamentos',
    '/panel/reportes',
    '/panel/perfil',
    '/panel/soporte',
  ],
  empresa_viewer: [
    '/panel',
    '/panel/notificaciones',
    '/panel/reportes',
    '/panel/perfil',
  ],
}

const allNavGroups = [
  {
    label: 'Empresa',
    items: [
      { path: '/panel', label: 'Tablero', icon: 'dashboard', roles: ['all'] },
      { path: '/panel/notificaciones', label: 'Notificaciones', icon: 'notifications', roles: ['all'] },
      { path: '/panel/solicitudes', label: 'Solicitudes Adelantos', icon: 'approval', roles: ['empresa_admin', 'empresa_rrhh'] },
      { path: '/panel/solicitudes-vinculacion', label: 'Solicitudes Empleados', icon: 'person_add', roles: ['empresa_admin', 'empresa_rrhh'] },
    ]
  },
  {
    label: 'Gestión',
    items: [
      { path: '/panel/empleados', label: 'Empleados', icon: 'groups', roles: ['empresa_admin', 'empresa_rrhh'] },
      { path: '/panel/departamentos', label: 'Departamentos', icon: 'business', roles: ['empresa_admin', 'empresa_rrhh'] },
      { path: '/panel/usuarios', label: 'Usuarios', icon: 'manage_accounts', roles: ['empresa_admin'] },
    ]
  },
  {
    label: 'Financiero',
    items: [
      { path: '/panel/finanzas', label: 'Finanzas', icon: 'payments', roles: ['empresa_admin'] },
      { path: '/panel/fondo', label: 'Fondo de Garantía', icon: 'account_balance', roles: ['empresa_admin'] },
      { path: '/panel/reportes', label: 'Reportes', icon: 'bar_chart', roles: ['all'] },
      { path: '/panel/reporte-nomina', label: 'Reporte de Nómina', icon: 'receipt_long', roles: ['empresa_admin', 'empresa_rrhh'] },
    ]
  },
  {
    label: 'Configuración',
    items: [
      { path: '/panel/integraciones', label: 'Integraciones', icon: 'link', roles: ['empresa_admin'] },
      { path: '/panel/roles', label: 'Roles y Permisos', icon: 'admin_panel_settings', roles: ['empresa_admin'] },
      { path: '/panel/perfil', label: 'Perfil', icon: 'settings', roles: ['all'] },
      { path: '/panel/pagos', label: 'Métodos de Pago', icon: 'credit_card', roles: ['empresa_admin'] },
      { path: '/panel/contrato', label: 'Convenio', icon: 'description', roles: ['empresa_admin'] },
    ]
  },
  {
    label: 'Soporte',
    items: [
      { path: '/panel/soporte', label: 'Soporte', icon: 'support_agent', roles: ['all'] },
      { path: '/panel/auditoria', label: 'Auditoría', icon: 'security', roles: ['empresa_admin'] },
    ]
  },
]

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()

  // Filtrar menú según el rol del usuario
  const navGroups = useMemo(() => {
    if (!user?.role) return []
    
    return allNavGroups
      .map(group => ({
        ...group,
        items: group.items.filter(item => 
          item.roles.includes('all') || item.roles.includes(user.role)
        )
      }))
      .filter(group => group.items.length > 0) // Eliminar grupos vacíos
  }, [user?.role])

  const handleLogout = () => {
    logout()
  }

  const pageTitle = (() => {
    for (const g of navGroups) {
      for (const item of g.items) {
        if (location.pathname === item.path) return item.label
      }
    }
    return 'Tablero'
  })()

  const breadcrumbs = (() => {
    const parts = []
    parts.push({ label: 'Panel', path: '/panel' })
    if (location.pathname !== '/panel') {
      parts.push({ label: pageTitle })
    }
    return parts
  })()

  return (
    <div className="dash-layout">
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-sidebar-header">
          <Link to="/panel" className="dash-logo"><img src="/img/logo.svg" alt="SueldoAlDía" className="dash-logo-img" /></Link>
          <span className="dash-badge">Empresa</span>
        </div>

        <nav className="dash-nav">
          {navGroups.map(group => (
            <div key={group.label} className="dash-nav-group">
              <span className="dash-nav-group-label">{group.label}</span>
              {group.items.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`dash-nav-item ${location.pathname === item.path ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="material-symbols-outlined dash-nav-icon">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          <button onClick={handleLogout} className="dash-logout-btn">
            <span className="material-symbols-outlined dash-nav-icon">logout</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="dash-overlay" onClick={() => setSidebarOpen(false)} />}

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button className="dash-hamburger" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
              <span></span><span></span><span></span>
            </button>

            <div className="dash-breadcrumbs">
              {breadcrumbs.map((b, i) => (
                <span key={i}>
                  {b.path ? <Link to={b.path}>{b.label}</Link> : <span>{b.label}</span>}
                  {i < breadcrumbs.length - 1 && <span className="bc-sep">/</span>}
                </span>
              ))}
            </div>
          </div>

          <div className="dash-topbar-right">
            <NotificationBell companyId={user?.companyId} to="/panel/notificaciones" />
            <div className="dash-company-info" style={{ marginRight: '12px', textAlign: 'right' }}>
              <span className="dash-company-name">{user?.name || 'Usuario'}</span>
              <span className="dash-company-role" style={{ fontSize: '0.75rem', color: '#64748b' }}>{user?.role?.replace('_', ' ')}</span>
            </div>
            <button className="dash-avatar-btn" aria-label="Perfil">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</button>
          </div>
        </header>

        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
