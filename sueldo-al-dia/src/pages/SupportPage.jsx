import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import './SupportPage.css'

function SupportPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  
  const [activeTab, setActiveTab] = useState('new')
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Formulario nuevo ticket
  const [ticketForm, setTicketForm] = useState({
    recipient: 'company', // 'company' o 'platform'
    subject: '',
    priority: 'media',
    message: '',
  })

  // Ticket seleccionado para ver detalles
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [ticketMessages, setTicketMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')

  useEffect(() => {
    if (activeTab === 'history') {
      fetchTickets()
    }
  }, [activeTab])

  const fetchTickets = async () => {
    try {
      setLoading(true)
      // Obtener tickets del empleado (necesitaremos crear este endpoint)
      const response = await api.get(`/employees/my-tickets`)
      setTickets(response.data || [])
    } catch (err) {
      console.error('Error al cargar tickets:', err)
      setTickets([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmitTicket = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!ticketForm.subject.trim() || !ticketForm.message.trim()) {
      setError('Por favor completa todos los campos')
      return
    }

    try {
      setLoading(true)
      
      // Determinar a quién enviar
      if (ticketForm.recipient === 'company') {
        // Enviar a la empresa
        await api.post(`/companies/${user.companyId}/tickets`, {
          subject: ticketForm.subject,
          priority: ticketForm.priority,
          message: ticketForm.message,
        })
      } else {
        // Enviar a plataforma (super admin)
        await api.post('/tickets/platform', {
          subject: ticketForm.subject,
          priority: ticketForm.priority,
          message: ticketForm.message,
          employeeId: user.employeeId,
        })
      }

      setSuccess('✅ Mensaje enviado correctamente')
      setTicketForm({
        recipient: 'company',
        subject: '',
        priority: 'media',
        message: '',
      })

      setTimeout(() => {
        setSuccess('')
        setActiveTab('history')
      }, 2000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al enviar el mensaje')
    } finally {
      setLoading(false)
    }
  }

  const handleViewTicket = async (ticket) => {
    try {
      setLoading(true)
      const response = await api.get(`/tickets/${ticket.id}`)
      setSelectedTicket(response.data)
      setTicketMessages(response.data.TicketMessages || [])
      setActiveTab('detail')
    } catch (err) {
      setError('Error al cargar detalles del ticket')
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim()) return

    try {
      await api.post(`/tickets/${selectedTicket.id}/messages`, {
        text: newMessage,
      })
      setNewMessage('')
      // Recargar mensajes
      handleViewTicket(selectedTicket)
    } catch (err) {
      setError('Error al enviar mensaje')
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      open: { text: 'Abierto', class: 'status-open' },
      inProgress: { text: 'En progreso', class: 'status-progress' },
      resolved: { text: 'Resuelto', class: 'status-resolved' },
      closed: { text: 'Cerrado', class: 'status-closed' },
    }
    return badges[status] || badges.open
  }

  const getPriorityBadge = (priority) => {
    const badges = {
      alta: { text: 'Alta', class: 'priority-high' },
      media: { text: 'Media', class: 'priority-medium' },
      baja: { text: 'Baja', class: 'priority-low' },
    }
    return badges[priority] || badges.media
  }

  return (
    <div className="support-page">
      {/* Header */}
      <header className="support-header">
        <button className="back-btn" onClick={() => navigate('/empleado')}>
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <div>
          <h1>Centro de Soporte</h1>
          <p>¿Necesitas ayuda? Estamos aquí para ti</p>
        </div>
      </header>

      {/* Tabs */}
      <div className="support-tabs">
        <button 
          className={`tab ${activeTab === 'new' ? 'active' : ''}`}
          onClick={() => setActiveTab('new')}
        >
          <span className="material-symbols-outlined">add_circle</span>
          Nuevo Mensaje
        </button>
        <button 
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <span className="material-symbols-outlined">history</span>
          Mis Mensajes
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="alert alert-error">
          <span className="material-symbols-outlined">error</span>
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success">
          <span className="material-symbols-outlined">check_circle</span>
          {success}
        </div>
      )}

      {/* Tab: Nuevo Mensaje */}
      {activeTab === 'new' && (
        <div className="support-content">
          <div className="support-card">
            <h2>Enviar Mensaje</h2>
            <form onSubmit={handleSubmitTicket}>
              {/* Destinatario */}
              <div className="form-group">
                <label>Destinatario</label>
                <div className="recipient-options">
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="recipient"
                      value="company"
                      checked={ticketForm.recipient === 'company'}
                      onChange={(e) => setTicketForm({ ...ticketForm, recipient: e.target.value })}
                    />
                    <div className="radio-content">
                      <span className="material-symbols-outlined">business</span>
                      <div>
                        <strong>Mi Empresa</strong>
                        <small>Contacta al equipo de RRHH de tu empresa</small>
                      </div>
                    </div>
                  </label>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="recipient"
                      value="platform"
                      checked={ticketForm.recipient === 'platform'}
                      onChange={(e) => setTicketForm({ ...ticketForm, recipient: e.target.value })}
                    />
                    <div className="radio-content">
                      <span className="material-symbols-outlined">support_agent</span>
                      <div>
                        <strong>Soporte SueldoAlDía</strong>
                        <small>Contacta al equipo de la plataforma</small>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Asunto */}
              <div className="form-group">
                <label>Asunto *</label>
                <input
                  type="text"
                  placeholder="¿En qué podemos ayudarte?"
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  maxLength={100}
                  required
                />
              </div>

              {/* Prioridad */}
              <div className="form-group">
                <label>Prioridad</label>
                <select
                  value={ticketForm.priority}
                  onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                >
                  <option value="baja">Baja - No urgente</option>
                  <option value="media">Media - Normal</option>
                  <option value="alta">Alta - Urgente</option>
                </select>
              </div>

              {/* Mensaje */}
              <div className="form-group">
                <label>Mensaje *</label>
                <textarea
                  placeholder="Describe tu consulta o problema..."
                  value={ticketForm.message}
                  onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                  rows={6}
                  maxLength={1000}
                  required
                />
                <small>{ticketForm.message.length}/1000 caracteres</small>
              </div>

              {/* Botones */}
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn-secondary"
                  onClick={() => setTicketForm({
                    recipient: 'company',
                    subject: '',
                    priority: 'media',
                    message: '',
                  })}
                >
                  Limpiar
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Enviando...' : 'Enviar Mensaje'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab: Historial */}
      {activeTab === 'history' && (
        <div className="support-content">
          <div className="support-card">
            <h2>Mis Mensajes</h2>
            {loading ? (
              <p className="loading">Cargando...</p>
            ) : tickets.length === 0 ? (
              <div className="empty-state">
                <span className="material-symbols-outlined">inbox</span>
                <p>No tienes mensajes aún</p>
                <button className="btn-primary" onClick={() => setActiveTab('new')}>
                  Enviar primer mensaje
                </button>
              </div>
            ) : (
              <div className="tickets-list">
                {tickets.map((ticket) => {
                  const status = getStatusBadge(ticket.status)
                  const priority = getPriorityBadge(ticket.priority)
                  
                  return (
                    <div key={ticket.id} className="ticket-item" onClick={() => handleViewTicket(ticket)}>
                      <div className="ticket-header">
                        <h3>{ticket.subject}</h3>
                        <div className="ticket-badges">
                          <span className={`badge ${status.class}`}>{status.text}</span>
                          <span className={`badge ${priority.class}`}>{priority.text}</span>
                        </div>
                      </div>
                      <div className="ticket-meta">
                        <span>
                          <span className="material-symbols-outlined">calendar_today</span>
                          {ticket.date || new Date(ticket.createdAt).toLocaleDateString()}
                        </span>
                        <span>
                          <span className="material-symbols-outlined">{ticket.companyId ? 'business' : 'support_agent'}</span>
                          {ticket.companyId ? 'Mi empresa' : 'Plataforma'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Detalle del ticket */}
      {activeTab === 'detail' && selectedTicket && (
        <div className="support-content">
          <div className="support-card">
            <button className="back-link" onClick={() => setActiveTab('history')}>
              <span className="material-symbols-outlined">arrow_back</span>
              Volver a mis mensajes
            </button>
            
            <div className="ticket-detail-header">
              <h2>{selectedTicket.subject}</h2>
              <div className="ticket-badges">
                <span className={`badge ${getStatusBadge(selectedTicket.status).class}`}>
                  {getStatusBadge(selectedTicket.status).text}
                </span>
                <span className={`badge ${getPriorityBadge(selectedTicket.priority).class}`}>
                  {getPriorityBadge(selectedTicket.priority).text}
                </span>
              </div>
            </div>

            {/* Mensajes */}
            <div className="messages-container">
              {ticketMessages.map((msg, index) => (
                <div key={index} className={`message ${msg.from === user.name || msg.from === user.email ? 'message-own' : 'message-other'}`}>
                  <div className="message-header">
                    <strong>{msg.from}</strong>
                    <small>{msg.time}</small>
                  </div>
                  <p>{msg.text}</p>
                </div>
              ))}
            </div>

            {/* Responder */}
            {selectedTicket.status !== 'closed' && (
              <form onSubmit={handleSendMessage} className="message-form">
                <textarea
                  placeholder="Escribe tu respuesta..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  rows={3}
                />
                <button type="submit" className="btn-primary">
                  <span className="material-symbols-outlined">send</span>
                  Enviar
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default SupportPage
