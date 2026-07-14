import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const AdminSeguridad = () => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('sesiones')
  const [toast, setToast] = useState({ show: false, message: '', type: '' })

  const fetchStats = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await api.get('/admin/security/stats')
      setStats(response.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar datos de seguridad')
      setToast({ show: true, message: 'Error al cargar datos de seguridad', type: 'error' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    const d = new Date(dateStr)
    return d.toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getRolBadgeColor = (rol) => {
    const colors = {
      super_admin: '#7c3aed',
      admin: '#2563eb',
      manager: '#0891b2',
      employee: '#059669'
    }
    return colors[rol] || '#6b7280'
  }

  const getEstadoBadge = (estado) => {
    if (estado === 'activo' || estado === 'active') {
      return <span className="status-badge" style={{ background: '#dcfce7', color: '#166534' }}>Activo</span>
    }
    if (estado === 'suspendido' || estado === 'suspended') {
      return <span className="status-badge" style={{ background: '#fee2e2', color: '#991b1b' }}>Suspendido</span>
    }
    if (estado === 'inactivo' || estado === 'inactive') {
      return <span className="status-badge" style={{ background: '#f3f4f6', color: '#6b7280' }}>Inactivo</span>
    }
    return <span className="status-badge" style={{ background: '#f3f4f6', color: '#6b7280' }}>{estado}</span>
  }

  const getTipoBadge = (tipo) => {
    const styles = {
      autenticacion: { bg: '#dbeafe', color: '#1e40af' },
      autorizacion: { bg: '#fef3c7', color: '#92400e' },
      acceso: { bg: '#d1fae5', color: '#065f46' },
      seguridad: { bg: '#fee2e2', color: '#991b1b' },
      sistema: { bg: '#e0e7ff', color: '#3730a3' }
    }
    const s = styles[tipo] || { bg: '#f3f4f6', color: '#6b7280' }
    return (
      <span className="status-badge" style={{ background: s.bg, color: s.color }}>
        {tipo?.charAt(0).toUpperCase() + tipo?.slice(1)}
      </span>
    )
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#6366f1', animation: 'spin 1s linear infinite' }}>
            progress_activity
          </span>
          <p style={{ marginTop: 12, color: '#6b7280', fontSize: 14 }}>Cargando datos de seguridad...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: 24 }}>
        <div className="dash-card" style={{ padding: 48, textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#ef4444' }}>error</span>
          <h2 style={{ marginTop: 16, color: '#1f2937' }}>Error al cargar</h2>
          <p style={{ color: '#6b7280', marginTop: 8 }}>{error}</p>
          <button className="btn btn-primary" onClick={fetchStats} style={{ marginTop: 16 }}>
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  const usuarios = stats?.usuarios || []
  const logsSeguridad = stats?.logs_seguridad || []
  const cambiosRol = stats?.cambios_rol || []
  const totalUsuarios = stats?.total_usuarios ?? usuarios.length
  const activos = stats?.activos ?? usuarios.filter(u => u.estado === 'activo' || u.estado === 'active').length
  const suspendidos = stats?.suspendidos ?? usuarios.filter(u => u.estado === 'suspendido' || u.estado === 'suspended').length
  const con2fa = stats?.con_2fa ?? 0
  const porcentaje2fa = stats?.porcentaje_2fa ?? (totalUsuarios > 0 ? Math.round((con2fa / totalUsuarios) * 100) : 0)
  const actividadSospechosa = stats?.actividad_sospechosa ?? logsSeguridad.filter(l => l.tipo === 'seguridad').length
  const usuariosSin2fa = usuarios.filter(u => !u.tiene_2fa && (u.estado === 'activo' || u.estado === 'active'))

  return (
    <div style={{ padding: '0 24px 24px' }}>
      {toast.show && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false, message: '', type: '' })} />
      )}

      <div className="dash-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1f2937', margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#ef4444' }}>shield</span>
            Gestión de Seguridad y Permisos
          </h1>
          <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: 14 }}>
            Monitoreo de accesos, sesiones y permisos del sistema
          </p>
        </div>
        <button className="btn btn-primary" onClick={fetchStats} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
          Actualizar
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#7c3aed' }}>group</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>Total usuarios</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#1f2937' }}>{totalUsuarios}</div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#16a34a' }}>check_circle</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>Activos</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#16a34a' }}>{activos}</div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#dc2626' }}>block</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>Suspendidos</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#dc2626' }}>{suspendidos}</div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#059669' }}>verified_user</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>2FA habilitado</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#059669' }}>{con2fa}</div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#d97706' }}>percent</span>
          </div>
          <div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>% 2FA</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#d97706' }}>{porcentaje2fa}%</div>
          </div>
        </div>
      </div>

      {/* Security Alerts */}
      {usuariosSin2fa.length > 0 && (
        <div className="dash-card" style={{ padding: 16, marginBottom: 24, background: '#fef3c7', border: '1px solid #fcd34d', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#d97706' }}>warning</span>
          <div>
            <strong style={{ color: '#92400e', fontSize: 14 }}>Atención: {usuariosSin2fa.length} usuario(s) activo(s) sin 2FA habilitado</strong>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#a16207' }}>
              Se recomienda solicitar la activación de autenticación de dos factores para mayor seguridad.
            </p>
          </div>
        </div>
      )}

      {actividadSospechosa > 0 && (
        <div className="dash-card" style={{ padding: 16, marginBottom: 24, background: '#fee2e2', border: '1px solid #fca5a5', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#dc2626' }}>gpp_maybe</span>
          <div>
            <strong style={{ color: '#991b1b', fontSize: 14 }}>Alerta: {actividadSospechosa} evento(s) sospechoso(s) reciente(s)</strong>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#b91c1c' }}>
              Se detectaron eventos de seguridad que requieren revisión.
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '2px solid #e5e7eb' }}>
        {[
          { key: 'sesiones', label: 'Sesiones y Accesos', icon: 'login' },
          { key: 'actividad', label: 'Actividad de Seguridad', icon: 'security' },
          { key: 'roles', label: 'Cambios de Rol', icon: 'admin_panel_settings' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px',
              border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 14, fontWeight: 500,
              borderBottom: activeTab === tab.key ? '2px solid #6366f1' : '2px solid transparent',
              marginBottom: -2,
              color: activeTab === tab.key ? '#6366f1' : '#6b7280',
              transition: 'all 0.2s'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Sesiones y Accesos */}
      {activeTab === 'sesiones' && (
        <div className="dash-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#6366f1' }}>login</span>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1f2937' }}>Sesiones y Accesos Recientes</h3>
          </div>
          <div className="dash-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Nombre</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rol</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Último Acceso</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Estado</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8 }}>inbox</span>
                      No hay sesiones registradas
                    </td>
                  </tr>
                ) : (
                  usuarios.map((u, idx) => (
                    <tr key={u.id || idx} style={{ borderTop: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#1f2937', fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: '50%', background: '#ede9fe',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, color: '#7c3aed', flexShrink: 0
                          }}>
                            {u.nombre?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                          {u.nombre}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280' }}>{u.email}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500,
                          background: `${getRolBadgeColor(u.rol)}18`, color: getRolBadgeColor(u.rol)
                        }}>
                          {u.rol?.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#9ca3af' }}>schedule</span>
                          {formatDate(u.ultimo_acceso)}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>{getEstadoBadge(u.estado)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Actividad de Seguridad */}
      {activeTab === 'actividad' && (
        <div className="dash-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#ef4444' }}>security</span>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1f2937' }}>Registro de Actividad de Seguridad</h3>
          </div>
          <div className="dash-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Acción</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Detalle</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tipo</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>IP</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {logsSeguridad.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8 }}>shield_lock</span>
                      No hay registros de actividad de seguridad
                    </td>
                  </tr>
                ) : (
                  logsSeguridad.map((log, idx) => (
                    <tr key={log.id || idx} style={{ borderTop: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#1f2937', fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="material-symbols-outlined" style={{
                            fontSize: 18,
                            color: log.tipo === 'seguridad' ? '#dc2626' : log.tipo === 'autenticacion' ? '#2563eb' : '#6b7280'
                          }}>
                            {log.tipo === 'seguridad' ? 'warning' : log.tipo === 'autenticacion' ? 'key' : log.tipo === 'autorizacion' ? 'lock' : 'info'}
                          </span>
                          {log.accion}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {log.detalle}
                      </td>
                      <td style={{ padding: '12px 16px' }}>{getTipoBadge(log.tipo)}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: '#9ca3af', fontFamily: 'monospace' }}>
                        {log.ip || '—'}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280' }}>
                        {formatDate(log.fecha)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Cambios de Rol */}
      {activeTab === 'roles' && (
        <div className="dash-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#8b5cf6' }}>admin_panel_settings</span>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#1f2937' }}>Historial de Cambios de Rol</h3>
          </div>
          <div className="dash-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Acción</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Detalle</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Valor Anterior</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Valor Nuevo</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {cambiosRol.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8 }}>swap_horiz</span>
                      No hay cambios de rol registrados
                    </td>
                  </tr>
                ) : (
                  cambiosRol.map((cambio, idx) => (
                    <tr key={cambio.id || idx} style={{ borderTop: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#1f2937', fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#8b5cf6' }}>swap_horiz</span>
                          {cambio.accion}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280' }}>
                        {cambio.detalle}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500,
                          background: '#fee2e2', color: '#991b1b'
                        }}>
                          {cambio.valor_anterior?.replace('_', ' ') || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500,
                          background: '#dcfce7', color: '#166534'
                        }}>
                          {cambio.valor_nuevo?.replace('_', ' ') || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280' }}>
                        {formatDate(cambio.fecha)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Security Summary Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginTop: 24 }}>
        <div className="dash-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 22, color: '#059669' }}>shield</span>
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#1f2937' }}>Resumen de Seguridad</h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: '#6b7280' }}>Tasa de adopción 2FA</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 100, height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{
                    width: `${porcentaje2fa}%`, height: '100%',
                    background: porcentaje2fa >= 80 ? '#16a34a' : porcentaje2fa >= 50 ? '#d97706' : '#dc2626',
                    borderRadius: 4, transition: 'width 0.5s'
                  }} />
                </div>
                <span style={{
                  fontSize: 14, fontWeight: 600,
                  color: porcentaje2fa >= 80 ? '#16a34a' : porcentaje2fa >= 50 ? '#d97706' : '#dc2626'
                }}>
                  {porcentaje2fa}%
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: '#6b7280' }}>Eventos sospechosos recientes</span>
              <span style={{
                fontSize: 14, fontWeight: 600,
                color: actividadSospechosa > 0 ? '#dc2626' : '#16a34a'
              }}>
                {actividadSospechosa}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: '#6b7280' }}>Usuarios sin 2FA (activos)</span>
              <span style={{
                fontSize: 14, fontWeight: 600,
                color: usuariosSin2fa.length > 0 ? '#d97706' : '#16a34a'
              }}>
                {usuariosSin2fa.length}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: '#6b7280' }}>Cuentas suspendidas</span>
              <span style={{
                fontSize: 14, fontWeight: 600,
                color: suspendidos > 0 ? '#dc2626' : '#16a34a'
              }}>
                {suspendidos}
              </span>
            </div>
          </div>
        </div>

        <div className="dash-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 22, color: '#d97706' }}>notification_important</span>
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: '#1f2937' }}>Indicadores de Seguridad</h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {usuariosSin2fa.length > 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                background: '#fef3c7', borderRadius: 8, border: '1px solid #fde68a'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#d97706' }}>key_off</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#92400e' }}>{usuariosSin2fa.length} usuario(s) sin 2FA</div>
                  <div style={{ fontSize: 12, color: '#a16207' }}>Riesgo de acceso no autorizado</div>
                </div>
              </div>
            )}
            {suspendidos > 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                background: '#fee2e2', borderRadius: 8, border: '1px solid #fca5a5'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#dc2626' }}>person_off</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#991b1b' }}>{suspendidos} cuenta(s) suspendida(s)</div>
                  <div style={{ fontSize: 12, color: '#b91c1c' }}>Verificar motivo de suspensión</div>
                </div>
              </div>
            )}
            {actividadSospechosa > 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                background: '#fef2f2', borderRadius: 8, border: '1px solid #fecaca'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#dc2626' }}>gpp_maybe</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#991b1b' }}>{actividadSospechosa} evento(s) sospechoso(s)</div>
                  <div style={{ fontSize: 12, color: '#b91c1c' }}>Revisar logs de actividad</div>
                </div>
              </div>
            )}
            {usuariosSin2fa.length === 0 && suspendidos === 0 && actividadSospechosa === 0 && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                background: '#dcfce7', borderRadius: 8, border: '1px solid #bbf7d0'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#16a34a' }}>verified_user</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#166534' }}>Todo en orden</div>
                  <div style={{ fontSize: 12, color: '#15803d' }}>No se detectaron problemas de seguridad</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default AdminSeguridad