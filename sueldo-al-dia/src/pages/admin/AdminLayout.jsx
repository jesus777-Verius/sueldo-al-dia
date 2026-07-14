import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const navItems = [
  { path: '/admin', label: 'Centro de Comando', icon: 'monitoring' },
  { path: '/admin/metricas', label: 'Métricas de Negocio', icon: 'analytics' },
  { path: '/admin/reportes', label: 'Reportes Avanzados', icon: 'assessment' },
  { path: '/admin/transacciones', label: 'Transacciones', icon: 'receipt_long' },
  { path: '/admin/finanzas', label: 'Ingresos', icon: 'savings' },
  { path: '/admin/empresas', label: 'Empresas', icon: 'apartment' },
  { path: '/admin/empleados', label: 'Empleados Global', icon: 'groups' },
  { path: '/admin/tickets', label: 'Tickets y Soporte', icon: 'confirmation_number' },
  { path: '/admin/fondos', label: 'Fondos de Garantía', icon: 'account_balance_wallet' },
  { path: '/admin/conciliacion', label: 'Conciliación', icon: 'balance' },
  { path: '/admin/quincenas', label: 'Quincenas', icon: 'date_range' },
  { path: '/admin/notificaciones', label: 'Notificaciones', icon: 'notifications' },
  { path: '/admin/anuncios', label: 'Anuncios/Broadcast', icon: 'campaign' },
  { path: '/admin/vinculacion', label: 'Vinculación', icon: 'link' },
  { path: '/admin/verificaciones', label: 'Verificaciones KYC', icon: 'verified_user' },
  { path: '/admin/usuarios', label: 'Usuarios y Roles', icon: 'manage_accounts' },
  { path: '/admin/operadores', label: 'Operadores', icon: 'support_agent' },
  { path: '/admin/integraciones', label: 'Integraciones', icon: 'hub' },
  { path: '/admin/webhooks', label: 'Webhooks Global', icon: 'webhook' },
  { path: '/admin/pagos', label: 'Métodos de Pago', icon: 'credit_card' },
  { path: '/admin/deducciones', label: 'Deducciones', icon: 'receipt' },
  { path: '/admin/departamentos', label: 'Departamentos', icon: 'domain' },
  { path: '/admin/seguridad', label: 'Seguridad', icon: 'shield' },
  { path: '/admin/seguridad-politicas', label: 'Políticas Seguridad', icon: 'policy' },
  { path: '/admin/biometrico', label: 'Monitoreo Biométrico', icon: 'fingerprint' },
  { path: '/admin/impersonacion', label: 'Impersonación', icon: 'swap_horiz' },
  { path: '/admin/health', label: 'System Health', icon: 'monitor_heart' },
  { path: '/admin/feature-flags', label: 'Feature Flags', icon: 'toggle_on' },
  { path: '/admin/export', label: 'Exportar Datos', icon: 'file_download' },
  { path: '/admin/solicitudes-demo', label: 'Solicitudes Demo', icon: 'contact_mail' },
  { path: '/admin/configuracion', label: 'Configuración', icon: 'settings' },
  { path: '/admin/auditoria', label: 'Auditoría', icon: 'search_insights' },
]

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const { user, logout } = useAuth()
  const handleLogout = () => logout()

  return (
    <div className="dash-layout">
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-sidebar-header">
          <Link to="/admin" className="dash-logo"><img src="/img/logo.svg" alt="SueldoAlDía" className="dash-logo-img" /></Link>
          <span className="dash-badge">Admin</span>
        </div>
        <nav className="dash-nav">
          {navItems.map(item => (
            <Link key={item.path} to={item.path} className={`dash-nav-item ${location.pathname === item.path ? 'active' : ''}`} onClick={() => setSidebarOpen(false)}>
              <span className="material-symbols-outlined dash-nav-icon">{item.icon}</span>{item.label}
            </Link>
          ))}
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
              <span className="dash-company-name">{user?.name || 'Admin'}</span>
              <span className="dash-company-role">Administrador de plataforma</span>
            </div>
            <div className="dash-avatar" style={{ background: '#ef4444' }}>{user?.name?.charAt(0)?.toUpperCase() || 'A'}</div>
          </div>
        </header>
        <main className="dash-content"><Outlet /></main>
      </div>
    </div>
  )
}

export default AdminLayout
