import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

// Campana de notificaciones real: consulta el backend, muestra el nº sin leer
// y permite marcar como leídas. `companyId` requerido; `to` es la ruta "Ver todas".
const TYPE_ICON = {
  pago: 'payments', alerta: 'warning', empleado: 'person', sincronizacion: 'sync',
  seguridad: 'shield', recordatorio: 'event', sistema: 'info', error: 'error',
}

// Un icono válido de Material Symbols es solo letras/guion bajo; si viene un emoji
// (datos antiguos) usamos el icono por tipo para no romper el diseño.
const resolveIcon = (n) => {
  if (n.icon && /^[a-z_]+$/.test(n.icon)) return n.icon
  return TYPE_ICON[n.type] || 'notifications'
}

function timeAgo(dateStr, timeStr) {
  try {
    const dt = new Date(`${dateStr}T${(timeStr || '00:00:00')}`)
    const diff = Date.now() - dt.getTime()
    if (Number.isNaN(diff)) return ''
    const min = Math.floor(diff / 60000)
    if (min < 1) return 'Hace un momento'
    if (min < 60) return `Hace ${min} min`
    const h = Math.floor(min / 60)
    if (h < 24) return `Hace ${h} h`
    const d = Math.floor(h / 24)
    return `Hace ${d} d`
  } catch { return '' }
}

function NotificationBell({ companyId, to = '/panel/notificaciones' }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const ref = useRef(null)
  const navigate = useNavigate()

  const load = () => {
    if (!companyId) return
    api.get(`/companies/${companyId}/notifications`)
      .then(res => setItems(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
  }

  useEffect(() => {
    load()
    const iv = setInterval(load, 30000) // refresco cada 30 s
    return () => clearInterval(iv)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId])

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const unread = items.filter(n => !n.read).length

  const markRead = (id) => {
    api.patch(`/companies/${companyId}/notifications/${id}/read`).catch(() => {})
    setItems(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }

  const markAll = () => {
    api.patch(`/companies/${companyId}/notifications/read-all`).catch(() => {})
    setItems(prev => prev.map(n => ({ ...n, read: true })))
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="dash-notif-btn" onClick={() => setOpen(o => !o)} aria-label="Notificaciones">
        <span className="material-symbols-outlined">notifications</span>
        {unread > 0 && <span className="dash-notif-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="dash-notif-dropdown" style={{ display: 'block' }}>
          <div className="notif-dropdown-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Notificaciones</span>
            {unread > 0 && (
              <button onClick={markAll} style={{ background: 'none', border: 'none', color: '#f97316', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                Marcar todas
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div style={{ padding: '1.5rem 1rem', textAlign: 'center', color: '#c2410c', fontSize: '0.85rem' }}>
              <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem', display: 'block', marginBottom: 6 }}>notifications_off</span>
              No tienes notificaciones
            </div>
          ) : items.slice(0, 6).map(n => (
            <div key={n.id} className={`notif-dropdown-item ${n.read ? '' : 'unread'}`} onClick={() => markRead(n.id)} style={{ cursor: 'pointer' }}>
              <span className="material-symbols-outlined notif-icon">{resolveIcon(n)}</span>
              <div>
                <span>{n.title}</span>
                <small>{timeAgo(n.date, n.time)}</small>
              </div>
            </div>
          ))}
          <div className="notif-dropdown-footer" onClick={() => { setOpen(false); navigate(to) }} style={{ cursor: 'pointer' }}>Ver todas</div>
        </div>
      )}
    </div>
  )
}

export default NotificationBell
