import { useState, useEffect, useMemo } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const typeIcons = {
  Alerta: { icon: 'warning', bg: 'linear-gradient(135deg, #ffedd5, #fed7aa)', color: '#ea580c' },
  Pago: { icon: 'payments', bg: 'linear-gradient(135deg, #d1fae5, #a7f3d0)', color: '#059669' },
  Empleado: { icon: 'person_add', bg: 'linear-gradient(135deg, #dbeafe, #bfdbfe)', color: '#2563eb' },
  Sincronización: { icon: 'sync', bg: 'linear-gradient(135deg, #ede9fe, #ddd6fe)', color: '#7c3aed' },
  Seguridad: { icon: 'security', bg: 'linear-gradient(135deg, #fce7f3, #fbcfe8)', color: '#db2777' },
  Recordatorio: { icon: 'info', bg: 'linear-gradient(135deg, #fef3c7, #fde68a)', color: '#d97706' },
  Sistema: { icon: 'settings', bg: 'linear-gradient(135deg, #f1f5f9, #e2e8f0)', color: '#475569' },
  Error: { icon: 'error', bg: 'linear-gradient(135deg, #fee2e2, #fecaca)', color: '#dc2626' },
}

const tabs = [
  { key: 'todas', label: 'Todas' },
  { key: 'no-leidas', label: 'No leídas' },
  { key: 'alertas', label: 'Alertas' },
  { key: 'pagos', label: 'Pagos' },
  { key: 'sistema', label: 'Sistema' },
]

function Notificaciones() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [loadError, setLoadError] = useState('')
  const [activeTab, setActiveTab] = useState('todas')
  const [selected, setSelected] = useState(new Set())
  const [notifs, setNotifs] = useState([])
  const [selectMode, setSelectMode] = useState(false)

  useEffect(() => {
    if (!user?.companyId) return
    api.get(`/companies/${user.companyId}/notifications`)
      .then(r => setNotifs(r.data))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }, [user?.companyId])

  const filtered = useMemo(() => {
    let list = notifs
    if (activeTab === 'no-leidas') list = list.filter(n => !n.read)
    else if (activeTab === 'alertas') list = list.filter(n => n.type === 'Alerta' || n.type === 'Error')
    else if (activeTab === 'pagos') list = list.filter(n => n.type === 'Pago')
    else if (activeTab === 'sistema') list = list.filter(n => ['Sincronización', 'Seguridad', 'Sistema', 'Recordatorio'].includes(n.type))
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(n => n.title.toLowerCase().includes(q) || n.type.toLowerCase().includes(q))
    }
    return list
  }, [notifs, activeTab, search])

  const unreadCount = notifs.filter(n => !n.read).length

  const grouped = useMemo(() => {
    const groups = { hoy: [], ayer: [], semana: [], anterior: [] }
    filtered.forEach(n => { groups[n.date]?.push(n) })
    return groups
  }, [filtered])

  const groupLabels = { hoy: 'Hoy', ayer: 'Ayer', semana: 'Esta semana', anterior: 'Anterior' }

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set())
    else setSelected(new Set(filtered.map(n => n.id)))
  }

  const markSelectedAsRead = () => {
    if (!user?.companyId) return
    const ids = [...selected]
    Promise.all(ids.map(id =>
      api.patch(`/companies/${user.companyId}/notifications/${id}/read`)
    )).then(() => {
      setNotifs(prev => prev.map(n => selected.has(n.id) ? { ...n, read: true } : n))
      setSelected(new Set())
    }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const toggleRead = (id) => {
    if (!user?.companyId) return
    api.patch(`/companies/${user.companyId}/notifications/${id}/read`)
      .then(() => {
        setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: !n.read } : n))
      }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const deleteNotif = (id) => {
    if (!user?.companyId) return
    api.delete(`/companies/${user.companyId}/notifications/${id}`)
      .then(() => {
        setNotifs(prev => prev.filter(n => n.id !== id))
        setSelected(prev => { const next = new Set(prev); next.delete(id); return next })
      }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const markAllAsRead = () => {
    if (!user?.companyId) return
    api.patch(`/companies/${user.companyId}/notifications/read-all`)
      .then(() => setNotifs(prev => prev.map(n => ({ ...n, read: true }))))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Centro de Notificaciones</h1>
          <p className="dash-page-sub">Mantente al día con todas las alertas y eventos de tu plataforma</p>
        </div>
        <div className="dash-header-actions">
          <span className="notif-header-stats">
            <strong>{unreadCount}</strong> sin leer de <strong>{notifs.length}</strong>
          </span>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <button
            className={`btn ${selectMode ? 'btn-primary' : 'btn-outline'} btn-sm`}
            onClick={() => { setSelectMode(!selectMode); setSelected(new Set()) }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
              {selectMode ? 'close' : 'checklist'}
            </span>
            {selectMode ? 'Cancelar' : 'Seleccionar'}
          </button>
          {selectMode && (
            <>
              <button className="btn btn-outline btn-sm" onClick={toggleAll}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                  {selected.size === filtered.length ? 'deselect' : 'select_all'}
                </span>
                {selected.size === filtered.length ? 'Deseleccionar' : 'Seleccionar todo'}
              </button>
              {selected.size > 0 && (
                <button className="btn btn-primary btn-sm" onClick={markSelectedAsRead}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>done_all</span>
                  Marcar ({selected.size})
                </button>
              )}
            </>
          )}
          {!selectMode && (
            <button className="btn btn-primary btn-sm" onClick={markAllAsRead}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>done_all</span>
              Marcar todas leídas
            </button>
          )}
        </div>
        <div className="dash-search">
          <span className="material-symbols-outlined dash-search-icon">search</span>
          <input
            type="text"
            placeholder="Buscar notificación..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="dash-search-clear" onClick={() => setSearch('')}>
              <span className="material-symbols-outlined">close</span>
            </button>
          )}
        </div>
      </div>

      <div className="notif-tabs">
        {tabs.map(tab => (
          <button
            key={tab.key}
            className={`notif-tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
            {tab.key === 'no-leidas' && unreadCount > 0 && (
              <span className="notif-tab-count">{unreadCount}</span>
            )}
            {tab.key === 'todas' && (
              <span className="notif-tab-count">{notifs.length}</span>
            )}
          </button>
        ))}
      </div>

      <div className="dash-card">
        {filtered.length === 0 ? (
          <div className="notif-empty">
            <span className="material-symbols-outlined notif-empty-icon">notifications_off</span>
            <h3>No hay notificaciones</h3>
            <p>No se encontraron notificaciones con los filtros actuales.</p>
          </div>
        ) : (
          <div className="notif-list">
            {Object.entries(grouped).map(([dateKey, items]) =>
              items.length > 0 && (
                <div key={dateKey}>
                  <div className="notif-date-divider">
                    <span>{groupLabels[dateKey]}</span>
                    <span className="notif-date-count">{items.length}</span>
                  </div>
                  {items.map(n => {
                    const style = typeIcons[n.type] || typeIcons.Sistema
                    return (
                      <div
                        key={n.id}
                        className={`notif-list-item ${!n.read ? 'unread' : ''} ${selectMode && selected.has(n.id) ? 'selected' : ''}`}
                        onClick={() => selectMode && toggleSelect(n.id)}
                      >
                        {selectMode && (
                          <div className="notif-check" onClick={e => e.stopPropagation()}>
                            <span className={`material-symbols-outlined ${selected.has(n.id) ? 'checked' : ''}`}>
                              {selected.has(n.id) ? 'check_circle' : 'radio_button_unchecked'}
                            </span>
                          </div>
                        )}
                        <div className="notif-list-icon" style={{ background: style.bg }}>
                          <span className="material-symbols-outlined" style={{ color: style.color }}>{n.icon}</span>
                        </div>
                        <div className="notif-list-body">
                          <div className="notif-list-header">
                            <span className="notif-list-type" style={{ color: style.color }}>{n.type}</span>
                            <span className="notif-list-time">{n.time}</span>
                          </div>
                          <p className="notif-list-title">{n.title}</p>
                        </div>
                        {!selectMode && (
                          <div className="notif-list-actions">
                            <button
                              className="notif-list-action"
                              title={n.read ? 'Marcar como no leído' : 'Marcar como leído'}
                              onClick={() => toggleRead(n.id)}
                            >
                              <span className="material-symbols-outlined">
                                {n.read ? 'mark_email_read' : 'mark_email_unread'}
                              </span>
                            </button>
                            <button
                              className="notif-list-action delete"
                              title="Eliminar"
                              onClick={() => deleteNotif(n.id)}
                            >
                              <span className="material-symbols-outlined">delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Notificaciones
