import { useState, useEffect } from 'react'
import api from '../services/api'
import './NotificationsList.css'

function NotificationsList() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const res = await api.get('/notifications/my-notifications')
      const notifs = Array.isArray(res.data) ? res.data : (res.data?.data || [])
      setNotifications(notifs)
      setLoading(false)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cargar notificaciones')
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`)
      // Actualizar localmente
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      )
    } catch (err) {
      console.error('Error al marcar notificación:', err)
    }
  }

  const markAllAsRead = async () => {
    try {
      await api.post('/notifications/mark-all-read')
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    } catch (err) {
      console.error('Error al marcar todas:', err)
    }
  }

  const unreadCount = notifications.filter(n => !n.read).length

  if (loading) {
    return (
      <div className="notifications-loading">
        <div className="spinner"></div>
        <p>Cargando notificaciones...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="notifications-error">
        <span className="material-symbols-outlined">error</span>
        <p>{error}</p>
      </div>
    )
  }

  const typeConfig = {
    success: { icon: 'check_circle', color: '#16a34a', bg: '#dcfce7' },
    warning: { icon: 'warning', color: '#d97706', bg: '#fed7aa' },
    error: { icon: 'error', color: '#dc2626', bg: '#fee2e2' },
    info: { icon: 'info', color: '#3b82f6', bg: '#dbeafe' },
  }

  return (
    <div className="notifications-container">
      <div className="notifications-header">
        <h2>
          <span className="material-symbols-outlined">notifications</span>
          Notificaciones
          {unreadCount > 0 && (
            <span className="unread-badge">{unreadCount}</span>
          )}
        </h2>
        {unreadCount > 0 && (
          <button onClick={markAllAsRead} className="mark-all-btn">
            <span className="material-symbols-outlined">done_all</span>
            Marcar todas
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="notifications-empty">
          <span className="material-symbols-outlined">notifications_off</span>
          <p>No tienes notificaciones</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notif) => {
            const config = typeConfig[notif.type] || typeConfig.info

            return (
              <div
                key={notif.id}
                className={`notification-card ${!notif.read ? 'unread' : ''}`}
                onClick={() => !notif.read && markAsRead(notif.id)}
              >
                <div className="notif-icon" style={{ background: config.bg }}>
                  <span className="material-symbols-outlined" style={{ color: config.color }}>
                    {config.icon}
                  </span>
                </div>

                <div className="notif-content">
                  <h3 className="notif-title">{notif.title || 'Notificación'}</h3>
                  <p className="notif-message">{notif.message}</p>
                  <span className="notif-date">
                    {new Date(notif.createdAt).toLocaleDateString('es-VE', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>

                {!notif.read && <div className="unread-dot"></div>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default NotificationsList
