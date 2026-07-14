import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const kbArticles = [
  { icon: 'api', title: 'Guía de integración API', desc: 'Conecta tu sistema de nómina con SueldoAlDía paso a paso.', color: '#f97316' },
  { icon: 'quiz', title: 'Preguntas frecuentes', desc: 'Respuestas a las dudas más comunes sobre la plataforma.', color: '#10b981' },
  { icon: 'menu_book', title: 'Manual del administrador', desc: 'Guía completa para gestionar tu panel de control.', color: '#8b5cf6' },
  { icon: 'gavel', title: 'Política de límites', desc: 'Entende los límites de retiro y condiciones de uso.', color: '#06b6d4' },
  { icon: 'build', title: 'Solución de problemas', desc: 'Diagnostica y resuelve incidencias técnicas comunes.', color: '#ec4899' },
  { icon: 'security', title: 'Seguridad y permisos', desc: 'Configura roles, accesos y medidas de seguridad.', color: '#f59e0b' },
]

const statusLabel = (s) => ({ open: 'Abierto', inProgress: 'En progreso', resolved: 'Resuelto', closed: 'Cerrado' }[s] || s)
const statusBadge = (s) => (s === 'resolved' || s === 'closed' ? 'success' : s === 'inProgress' ? 'warning' : 'info')

function Support() {
  const { user } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loadError, setLoadError] = useState('')
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [selectedMsgs, setSelectedMsgs] = useState([])
  const [newMsg, setNewMsg] = useState('')
  const [ticketFilter, setTicketFilter] = useState('all')
  const [showNewTicket, setShowNewTicket] = useState(false)
  const [newTicket, setNewTicket] = useState({ subject: '', priority: 'media', message: '' })

  useEffect(() => {
    if (!user?.companyId) return
    api.get(`/companies/${user.companyId}/tickets`).then(r => setTickets(r.data)).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }, [user?.companyId])

  const filteredTickets = ticketFilter === 'all' ? tickets : tickets.filter(t => t.status === ticketFilter)

  const handleSelectTicket = (t) => {
    setSelectedTicket(t)
    api.get(`/tickets/${t.id}`).then(r => setSelectedMsgs(r.data.TicketMessages || r.data.messages || [])).catch(() => setSelectedMsgs([]))
  }

  const handleSendMsg = () => {
    if (!newMsg.trim() || !selectedTicket) return
    api.post(`/tickets/${selectedTicket.id}/messages`, { text: newMsg })
      .then(() => {
        setNewMsg('')
        return api.get(`/tickets/${selectedTicket.id}`)
      })
      .then(r => setSelectedMsgs(r.data.TicketMessages || r.data.messages || []))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleCreateTicket = () => {
    if (!user?.companyId || !newTicket.subject.trim()) return
    api.post(`/companies/${user.companyId}/tickets`, newTicket)
      .then(() => api.get(`/companies/${user.companyId}/tickets`))
      .then(r => {
        setTickets(r.data)
        setShowNewTicket(false)
        setNewTicket({ subject: '', priority: 'media', message: '' })
      })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const displayMsgs = selectedTicket ? selectedMsgs : []

  return (
    <div>
      <div className="dash-page-header">
        <h1>Soporte y Ayuda</h1>
        <p className="dash-page-sub">Resuelve tus dudas y contacta al equipo de operaciones</p>
      </div>

      {loadError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{loadError}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #10b981, #34d399)' }}>
              <span className="material-symbols-outlined">support_agent</span>
            </div>
            <div className="kpi-trend up">
              <span className="material-symbols-outlined">check_circle</span>
              0.5h
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Tiempo de respuesta</span>
            <span className="kpi-value">~30 min</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #f97316, #fb923c)' }}>
              <span className="material-symbols-outlined">confirmation_number</span>
            </div>
            <div className="kpi-trend neutral">
              <span className="material-symbols-outlined">local_offer</span>
              {tickets.length}
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Tickets activos</span>
            <span className="kpi-value">{tickets.length}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #8b5cf6, #a78bfa)' }}>
              <span className="material-symbols-outlined">done_all</span>
            </div>
            <div className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              33%
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Tasa de resolución</span>
            <span className="kpi-value">95%</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #06b6d4, #22d3ee)' }}>
              <span className="material-symbols-outlined">library_books</span>
            </div>
            <div className="kpi-trend neutral">
              <span className="material-symbols-outlined">article</span>
              {kbArticles.length}
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Artículos disponibles</span>
            <span className="kpi-value">{kbArticles.length}</span>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Centro de conocimiento</h2>
          <button className="btn btn-sm btn-outline" onClick={() => alert('La búsqueda de artículos estará disponible próximamente. Revisa el centro de conocimiento más abajo.')}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>search</span>
            Buscar artículos
          </button>
        </div>
        <p className="dash-card-desc">Documentación técnica y guías rápidas para integrar y usar la plataforma.</p>
        <div className="kb-grid">
          {kbArticles.map((a, i) => (
            <div key={i} className="kb-card">
              <div className="kb-icon" style={{ background: `${a.color}15`, color: a.color }}>
                <span className="material-symbols-outlined">{a.icon}</span>
              </div>
              <div className="kb-info">
                <strong>{a.title}</strong>
                <p>{a.desc}</p>
              </div>
              <span className="material-symbols-outlined kb-arrow">chevron_right</span>
            </div>
          ))}
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Tickets de soporte</h2>
            <button className="btn btn-sm btn-primary" onClick={() => setShowNewTicket(true)}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
              Nuevo ticket
            </button>
          </div>
          <div className="ticket-filters">
            {[['all', 'Todos'], ['open', 'Abierto'], ['inProgress', 'En progreso'], ['resolved', 'Resuelto'], ['closed', 'Cerrado']].map(([val, label]) => (
              <button key={val} className={`chip ${ticketFilter === val ? 'active' : ''}`} onClick={() => setTicketFilter(val)}>
                {label}
              </button>
            ))}
          </div>
          <div className="ticket-list">
            {filteredTickets.map(t => (
              <div key={t.id} className="ticket-item" onClick={() => handleSelectTicket(t)}>
                <div className="ticket-h">
                  <span className="ticket-id">{String(t.id).slice(0, 8)}</span>
                  <span className={`ticket-priority ${(t.priority || '').toLowerCase()}`}>{t.priority}</span>
                </div>
                <span className="ticket-subj">{t.subject}</span>
                <div className="ticket-footer">
                  <span className={`status-badge ${statusBadge(t.status)}`}>
                    {statusLabel(t.status)}
                  </span>
                  <span className="ticket-date">{t.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-card">
          <h2>Contacto directo</h2>
          <p className="dash-card-desc">Comunícate directamente con nuestro equipo de operaciones.</p>
          <div className="contact-channels-vert">
            <div className="chan-card">
              <div className="chan-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                <span className="material-symbols-outlined">mail</span>
              </div>
              <div className="chan-info">
                <strong>Email</strong>
                <span>soporte@sueldoaldia.com</span>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => { window.location.href = 'mailto:soporte@sueldoaldia.com' }}>Enviar</button>
            </div>
            <div className="chan-card">
              <div className="chan-icon" style={{ background: '#d1fae5', color: '#059669' }}>
                <span className="material-symbols-outlined">call</span>
              </div>
              <div className="chan-info">
                <strong>Teléfono</strong>
                <span>+58 424-1234567</span>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => { window.location.href = 'tel:+584241234567' }}>Llamar</button>
            </div>
            <div className="chan-card">
              <div className="chan-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                <span className="material-symbols-outlined">chat</span>
              </div>
              <div className="chan-info">
                <strong>WhatsApp</strong>
                <span>+58 424-1234567</span>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => { window.open('https://wa.me/584241234567', '_blank') }}>Escribir</button>
            </div>
            <div className="chan-card">
              <div className="chan-icon" style={{ background: '#ede9fe', color: '#7c3aed' }}>
                <span className="material-symbols-outlined">schedule</span>
              </div>
              <div className="chan-info">
                <strong>Horario de atención</strong>
                <span>Lun–Vie 8:00 am – 6:00 pm</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedTicket && (
        <div className="modal-overlay" onClick={() => { setSelectedTicket(null); setSelectedMsgs([]) }}>
          <div className="modal-card modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="ticket-modal-h">
                  <h3>{selectedTicket.id}</h3>
                  <span className={`status-badge ${statusBadge(selectedTicket.status)}`}>
                    {statusLabel(selectedTicket.status)}
                  </span>
                </div>
                <span className="modal-sub">{selectedTicket.subject}</span>
              </div>
              <button className="modal-close" onClick={() => { setSelectedTicket(null); setSelectedMsgs([]) }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="chat-thread">
                {displayMsgs.map((m, i) => (
                  <div key={i} className={`chat-bubble ${m.from === 'Tú' ? 'mine' : 'theirs'}`}>
                    <div className="cb-header">
                      <strong>{m.from}</strong>
                      <span>{m.time}</span>
                    </div>
                    <p>{m.text}</p>
                  </div>
                ))}
              </div>
              <div className="chat-input">
                <input type="text" placeholder="Escribe tu mensaje..." value={newMsg} onChange={e => setNewMsg(e.target.value)} />
                <button className="btn btn-primary btn-sm" disabled={!newMsg.trim()} onClick={handleSendMsg}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
                  Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showNewTicket && (
        <div className="modal-overlay" onClick={() => setShowNewTicket(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Nuevo ticket</h3>
                <span className="modal-sub">Describe tu consulta y te responderemos pronto</span>
              </div>
              <button className="modal-close" onClick={() => setShowNewTicket(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="conn-field">
                <label>Asunto</label>
                <input type="text" placeholder="Resumen del problema" value={newTicket.subject}
                  onChange={e => setNewTicket(prev => ({ ...prev, subject: e.target.value }))} />
              </div>
              <div className="conn-field">
                <label>Prioridad</label>
                <select value={newTicket.priority} onChange={e => setNewTicket(prev => ({ ...prev, priority: e.target.value }))}>
                  <option value="alta">Alta</option>
                  <option value="media">Media</option>
                  <option value="baja">Baja</option>
                </select>
              </div>
              <div className="conn-field">
                <label>Mensaje</label>
                <textarea rows={4} placeholder="Describe tu consulta..." value={newTicket.message}
                  onChange={e => setNewTicket(prev => ({ ...prev, message: e.target.value }))} />
              </div>
              <div className="wizard-actions" style={{ marginTop: 12, paddingTop: 12 }}>
                <button className="btn btn-primary btn-sm" disabled={!newTicket.subject.trim()} onClick={handleCreateTicket}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                  Crear ticket
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => setShowNewTicket(false)}>Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Support
