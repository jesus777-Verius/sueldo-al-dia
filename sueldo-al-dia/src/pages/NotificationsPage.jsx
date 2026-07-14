import { useNavigate } from 'react-router-dom'
import NotificationsList from '../components/NotificationsList'
import './NotificationsPage.css'

function NotificationsPage() {
  const navigate = useNavigate()

  return (
    <div className="notifications-page">
      <header className="notif-page-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1>Notificaciones</h1>
        <div style={{ width: 40 }}></div>
      </header>

      <main className="notif-page-content">
        <NotificationsList />
      </main>
    </div>
  )
}

export default NotificationsPage
