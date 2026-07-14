import './NotificationBadge.css'

function NotificationBadge({ count, showDot = false, isNew = false }) {
  if (count === 0 && !showDot) return null

  return (
    <div className="notification-badge">
      {count > 0 ? (
        <span className={`notification-badge-count ${isNew ? 'new' : ''}`}>
          {count > 99 ? '99+' : count}
        </span>
      ) : showDot ? (
        <span className="notification-dot"></span>
      ) : null}
    </div>
  )
}

export default NotificationBadge
