import { useState, useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import useNotifications from '../../hooks/useNotifications'
import NotificationBadge from '../../components/NotificationBadge'

const navItems = [
  { path: '/operador', label: 'Inicio', icon: 'dashboard' },
  { path: '/operador/solicitudes', label: 'Solicitudes', icon: 'inbox' },
  { path: '/operador/historial', label: 'Historial', icon: 'history' },
  { path: '/operador/tickets', label: 'Tickets', icon: 'confirmation_number' },
]

function OperadorLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()
  
  // Hook de notificaciones en tiempo real
  const { 
    pendingCount, 
    hasNewNotifications, 
    markAsRead,
    requestNotificationPermission 
  } = useNotifications({ 
    enabled: true, 
    interval: 15000, // Verificar cada 15 segundos
    role: 'operador' 
  })

  // Solicitar permiso de notificaciones al montar
  useEffect(() => {
    requestNotificationPermission()
  }, [])

  // Marcar como leído cuando se visita la página de solicitudes
  useEffect(() => {
    if (location.pathname === '/operador/solicitudes' && hasNewNotifications) {
      markAsRead()
    }
  }, [location.pathname, hasNewNotifications, markAsRead])

  const handleLogout = () => logout()

  return (
    <div className="dash-layout">
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-sidebar-header">
          <Link to="/operador" className="dash-logo"><img src="/img/logo.svg" alt="SueldoAlDía" className="dash-logo-img" /></Link>
          <span className="dash-badge">Operador</span>
        </div>
        <nav className="dash-nav">
          {navItems.map(item => {
            const isActive = location.pathname === item.path
            const isSolicitudes = item.path === '/operador/solicitudes'
            
            return (
              <Link 
                key={item.path} 
                to={item.path} 
                className={`dash-nav-item ${isActive ? 'active' : ''}`} 
                onClick={() => setSidebarOpen(false)}
                style={{ position: 'relative' }}
              >
                <span className="material-symbols-outlined dash-nav-icon">{item.icon}</span>
                {item.label}
                {isSolicitudes && pendingCount > 0 && (
                  <NotificationBadge 
                    count={pendingCount} 
                    isNew={hasNewNotifications}
                  />
                )}
              </Link>
            )
          })}
        </nav>
        <div className="dash-sidebar-footer">
          <button onClick={handleLogout} className="dash-logout-btn"><span className="material-symbols-outlined dash-nav-icon">logout</span>Cerrar sesión</button>
        </div>
      </aside>
      {sidebarOpen && <div className="dash-overlay" onClick={() => setSidebarOpen(false)} />}
      <div className="dash-main">
        <header className="dash-topbar">
          <button className="dash-hamburger" onClick={() => setSidebarOpen(true)} aria-label="Abrir menú">
            <span></span><span></span><span></span>
          </button>
          <div className="dash-topbar-right">
            <div className="dash-company-info">
              <span className="dash-company-name">{user?.name || 'Operador'}</span>
              <span className="dash-company-role">Operador</span>
            </div>
            <div className="dash-avatar" style={{ background: '#f59e0b' }}>{user?.name?.charAt(0)?.toUpperCase() || 'O'}</div>
          </div>
        </header>
        <main className="dash-content"><Outlet /></main>
      </div>
    </div>
  )
}

export default OperadorLayout
