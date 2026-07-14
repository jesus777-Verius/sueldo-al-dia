import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const TYPE_CONFIG = {
  alerta: { icon: 'warning', label: 'Alerta', color: '#f59e0b', bg: '#fef3c7' },
  pago: { icon: 'payment', label: 'Pago', color: '#10b981', bg: '#d1fae5' },
  empleado: { icon: 'person', label: 'Empleado', color: '#3b82f6', bg: '#dbeafe' },
  sincronizacion: { icon: 'sync', label: 'Sincronización', color: '#8b5cf6', bg: '#ede9fe' },
  seguridad: { icon: 'security', label: 'Seguridad', color: '#ef4444', bg: '#fee2e2' },
  sistema: { icon: 'info', label: 'Sistema', color: '#6b7280', bg: '#f3f4f6' },
  error: { icon: 'error', label: 'Error', color: '#ef4444', bg: '#fee2e2' },
  success: { icon: 'check_circle', label: 'Éxito', color: '#10b981', bg: '#d1fae5' },
}

const FILTER_TABS = [
  { key: 'todas', label: 'Todas' },
  { key: 'alerta', label: 'Alertas' },
  { key: 'pago', label: 'Pagos' },
  { key: 'empleado', label: 'Empleados' },
  { key: 'sincronizacion', label: 'Sincronización' },
  { key: 'seguridad', label: 'Seguridad' },
  { key: 'sistema', label: 'Sistema' },
]

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  const now = new Date()
  const diffMs = now - d
  const diffMin = Math.floor(diffMs / 60000)
  const diffHr = Math.floor(diffMs / 3600000)
  if (diffMin < 1) return 'Ahora mismo'
  if (diffMin < 60) return `Hace ${diffMin} min`
  if (diffHr < 24) return `Hace ${diffHr}h`
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function AdminNotificaciones() {
  const [notifications, setNotifications] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('todas')
  const [statusFilter, setStatusFilter] = useState('all')
  const [toast, setToast] = useState(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [notifRes, statsRes] = await Promise.all([
        api.get('/admin/notifications'),
        api.get('/admin/notifications/stats'),
      ])
      setNotifications(notifRes.data?.data || notifRes.data || [])
      setStats(statsRes.data?.data || statsRes.data || null)
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar las notificaciones')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const markAsRead = async (id) => {
    try {
      await api.put(`/admin/notifications/${id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, leida: true, read: true } : n))
      )
      setStats((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          total_no_leidas: Math.max(0, (prev.total_no_leidas || 0) - 1),
          total_leidas: (prev.total_leidas || 0) + 1,
        }
      })
      setToast({ type: 'success', message: 'Notificación marcada como leída' })
    } catch {
      setToast({ type: 'error', message: 'Error al marcar la notificación' })
    }
  }

  const markAllAsRead = async () => {
    const unread = filteredNotifications.filter((n) => !n.leida && !n.read)
    if (unread.length === 0) return
    try {
      await Promise.all(unread.map((n) => api.put(`/admin/notifications/${n.id}/read`)))
      setNotifications((prev) => prev.map((n) => ({ ...n, leida: true, read: true })))
      setStats((prev) => {
        if (!prev) return prev
        return { ...prev, total_no_leidas: 0, total_leidas: (prev.total || 0) }
      })
      setToast({ type: 'success', message: `${unread.length} notificaciones marcadas como leídas` })
    } catch {
      setToast({ type: 'error', message: 'Error al marcar notificaciones' })
    }
  }

  const isUnread = (n) => !n.leida && !n.read

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab !== 'todas' && n.tipo !== activeTab) return false
    if (statusFilter === 'unread' && !isUnread(n)) return false
    if (statusFilter === 'read' && isUnread(n)) return false
    return true
  })

  const unreadCount = stats?.total_no_leidas ?? notifications.filter(isUnread).length

  const getStatsForType = (tipo) => {
    if (stats?.por_tipo) {
      const found = stats.por_tipo.find((t) => t.tipo === tipo)
      return found?.count ?? 0
    }
    return notifications.filter((n) => n.tipo === tipo).length
  }

  const getTypeConfig = (tipo) => TYPE_CONFIG[tipo] || TYPE_CONFIG.sistema

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#6b7280', animation: 'spin 1s linear infinite' }}>
          progress_activity
        </span>
        <p style={{ marginTop: '1rem', color: '#6b7280' }}>Cargando notificaciones...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#ef4444' }}>error</span>
        <p style={{ marginTop: '1rem', color: '#ef4444' }}>{error}</p>
        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={fetchData}>
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: '1.5rem 2rem' }}>
      {toast && (
        <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />
      )}

      {/* Header */}
      <div className="dash-page-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700, color: '#111827' }}>
              Centro de Notificaciones
            </h1>
            <p style={{ margin: '0.25rem 0 0', color: '#6b7280', fontSize: '0.9rem' }}>
              Gestiona y revisa todas las notificaciones del sistema
            </p>
          </div>
          {unreadCount > 0 && (
            <button className="btn btn-primary" onClick={markAllAsRead} style={{ whiteSpace: 'nowrap' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 6 }}>
                done_all
              </span>
              Marcar todas como leídas
            </button>
          )}
        </div>
      </div>

      {/* Critical Alert */}
      {unreadCount > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.875rem 1.25rem',
            marginBottom: '1.25rem',
            background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
            border: '1px solid #f59e0b',
            borderRadius: '10px',
            fontWeight: 500,
          }}
        >
          <span className="material-symbols-outlined" style={{ color: '#d97706', fontSize: 24 }}>notifications_active</span>
          <span style={{ color: '#92400e' }}>
            Tienes <strong>{unreadCount}</strong> notificación{unreadCount !== 1 ? 'es' : ''} sin leer
          </span>
        </div>
      )}

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="dash-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#3b82f6' }}>notifications</span>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827' }}>
              {stats?.total ?? notifications.length}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>Total</div>
          </div>
        </div>
        <div className="dash-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#f59e0b' }}>mark_email_unread</span>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#d97706' }}>{unreadCount}</div>
            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>No leídas</div>
          </div>
        </div>
        <div className="dash-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#10b981' }}>mark_email_read</span>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#059669' }}>
              {stats?.total_leidas ?? notifications.filter((n) => !isUnread(n)).length}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>Leídas</div>
          </div>
        </div>
      </div>

      {/* Type Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem' }}>
        {Object.entries(TYPE_CONFIG).map(([tipo, cfg]) => {
          const count = getStatsForType(tipo)
          if (count === 0 && stats?.por_tipo) return null
          return (
            <div
              key={tipo}
              className="dash-card"
              style={{
                padding: '0.875rem 1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderLeft: `3px solid ${cfg.color}`,
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20, color: cfg.color }}>{cfg.icon}</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: '1rem', color: '#111827' }}>{count}</div>
                <div style={{ fontSize: '0.72rem', color: '#6b7280' }}>{cfg.label}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              className={activeTab === tab.key ? 'btn btn-primary' : 'btn btn-outline'}
              onClick={() => setActiveTab(tab.key)}
              style={{ padding: '0.4rem 1rem', fontSize: '0.82rem' }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '0.375rem' }}>
          {[
            { key: 'all', label: 'Todas' },
            { key: 'unread', label: 'No leídas' },
            { key: 'read', label: 'Leídas' },
          ].map((sf) => (
            <button
              key={sf.key}
              className={statusFilter === sf.key ? 'btn btn-primary' : 'btn btn-outline'}
              onClick={() => setStatusFilter(sf.key)}
              style={{ padding: '0.4rem 1rem', fontSize: '0.82rem' }}
            >
              {sf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications List */}
      {filteredNotifications.length === 0 ? (
        <div className="dash-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#d1d5db' }}>notifications_off</span>
          <p style={{ marginTop: '0.75rem', color: '#9ca3af', fontSize: '0.95rem' }}>No hay notificaciones que mostrar</p>
        </div>
      ) : (
        <div className="dash-table-wrapper">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredNotifications.map((notif) => {
              const cfg = getTypeConfig(notif.tipo)
              const unread = isUnread(notif)
              return (
                <div
                  key={notif.id}
                  className="dash-card"
                  onClick={() => !unread && markAsRead(notif.id)}
                  style={{
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    cursor: unread ? 'pointer' : 'default',
                    background: unread
                      ? notif.tipo === 'alerta' || notif.tipo === 'error'
                        ? 'linear-gradient(135deg, #fffbeb, #fef3c7)'
                        : 'linear-gradient(135deg, #eff6ff, #dbeafe)'
                      : '#ffffff',
                    border: unread ? `1px solid ${cfg.color}33` : '1px solid #e5e7eb',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {/* Icon */}
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: '10px',
                      background: cfg.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 22, color: cfg.color }}>
                      {cfg.icon}
                    </span>
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontWeight: unread ? 700 : 500,
                          fontSize: '0.95rem',
                          color: '#111827',
                        }}
                      >
                        {notif.titulo || notif.title || 'Sin título'}
                      </span>
                      <span
                        className="status-badge"
                        style={{
                          fontSize: '0.7rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '9999px',
                          background: cfg.bg,
                          color: cfg.color,
                          fontWeight: 600,
                          textTransform: 'capitalize',
                        }}
                      >
                        {cfg.label}
                      </span>
                      {unread && (
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6', flexShrink: 0 }} />
                      )}
                    </div>
                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#6b7280', lineHeight: 1.4 }}>
                      {notif.mensaje || notif.message || ''}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.78rem', color: '#9ca3af', flexWrap: 'wrap' }}>
                      {(notif.empresa || notif.company) && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>business</span>
                          {notif.empresa || notif.company}
                        </span>
                      )}
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>schedule</span>
                        {formatDate(notif.fecha || notif.created_at || notif.date)}
                      </span>
                      <span
                        style={{
                          padding: '0.1rem 0.45rem',
                          borderRadius: '6px',
                          background: unread ? '#dbeafe' : '#f3f4f6',
                          color: unread ? '#2563eb' : '#6b7280',
                          fontWeight: 500,
                          fontSize: '0.72rem',
                        }}
                      >
                        {unread ? 'No leída' : 'Leída'}
                      </span>
                    </div>
                  </div>

                  {/* Read action */}
                  {unread && (
                    <button
                      className="btn btn-outline"
                      onClick={(e) => {
                        e.stopPropagation()
                        markAsRead(notif.id)
                      }}
                      title="Marcar como leída"
                      style={{
                        padding: '0.35rem',
                        borderRadius: '8px',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>mark_email_read</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
