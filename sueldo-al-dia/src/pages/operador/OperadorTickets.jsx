import { useState, useEffect } from 'react'
import api from '../../services/api'

function OperadorTickets() {
  const [tickets, setTickets] = useState([])
  const [activeFilter, setActiveFilter] = useState('Todos')
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')

  const fetchTickets = async () => {
    try {
      const res = await api.get('/tickets/pending')
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.tickets || [])
      setTickets(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.response?.data?.error || 'Ocurrió un error, intenta de nuevo')
    }
  }

  useEffect(() => {
    fetchTickets()
  }, [])

  const loadDetail = async (id) => {
    setDetailLoading(true)
    try {
      const res = await api.get(`/tickets/${id}`)
      setDetail(res.data?.data || res.data || null)
    } catch (err) {
      setError(err.response?.data?.error || 'Ocurrió un error, intenta de nuevo')
    } finally {
      setDetailLoading(false)
    }
  }

  const openDetail = (id) => {
    setReply('')
    setDetail({ id, loading: true })
    loadDetail(id)
  }

  const closeDetail = () => {
    setDetail(null)
    setReply('')
  }

  const sendReply = async () => {
    if (!reply.trim() || !detail?.id) return
    try {
      await api.post(`/tickets/${detail.id}/messages`, { text: reply.trim() })
      setReply('')
      await loadDetail(detail.id)
    } catch (err) {
      setError(err.response?.data?.error || 'Ocurrió un error, intenta de nuevo')
    }
  }

  const changeStatus = async (status) => {
    if (!detail?.id) return
    try {
      await api.patch(`/tickets/${detail.id}/status`, { status })
      await loadDetail(detail.id)
      await fetchTickets()
    } catch (err) {
      setError(err.response?.data?.error || 'Ocurrió un error, intenta de nuevo')
    }
  }

  const statusClass = (status) => {
    const s = (status || '').toLowerCase()
    if (s === 'resuelto' || s === 'resolved' || s === 'cerrado' || s === 'closed') return 'success'
    if (s === 'alta' || s === 'high' || s === 'critico' || s === 'critical') return 'error'
    return 'warning'
  }

  const filtered = activeFilter === 'Todos'
    ? tickets
    : tickets.filter(t => {
        const s = (t.status || t.estado || '').toLowerCase()
        const f = activeFilter.toLowerCase()
        return s.includes(f) ||
               (f === 'abiertos' && (s === 'abierto' || s === 'open' || s === 'pending')) ||
               (f === 'en progreso' && (s === 'en progreso' || s === 'in progress' || s === 'progress'))
      })

  return (
    <div>
      <div className="dash-page-header">
        <h1>Tickets de Soporte</h1>
        <p className="dash-page-sub">Incidentes reportados por las empresas</p>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{error}</div>}

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <button className="btn btn-outline" onClick={() => setActiveFilter('Todos')}>Todos</button>
          <button className="btn btn-outline" onClick={() => setActiveFilter('Abiertos')}>Abiertos</button>
          <button className="btn btn-outline" onClick={() => setActiveFilter('En progreso')}>En progreso</button>
          <button className="btn btn-outline" onClick={() => setActiveFilter('Resueltos')}>Resueltos</button>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr><th>Ticket</th><th>Empresa</th><th>Asunto</th><th>Prioridad</th><th>Estado</th><th>Asignado</th><th>Acción</th></tr>
            </thead>
            <tbody>
              {filtered.map((t, i) => (
                <tr key={t.id || i}>
                  <td><span className="ticket-id">{t.ticketId || t.ticket_id || (t.id ? `#TKT-${String(t.id).padStart(4, '0')}` : '—')}</span></td>
                  <td>{t.Company?.businessName || t.company?.name || t.empresa || t.companyName || '—'}</td>
                  <td>{t.subject || t.asunto || '—'}</td>
                  <td><span className={`status-badge ${statusClass(t.priority || t.prioridad)}`}>{t.priority || t.prioridad || '—'}</span></td>
                  <td><span className={`status-badge ${statusClass(t.status || t.estado)}`}>{t.status || t.estado || '—'}</span></td>
                  <td>{t.assignedTo || t.asignado || t.assigned || '—'}</td>
                  <td><button className="btn btn-sm btn-outline" onClick={() => openDetail(t.id)}>Ver</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {detail && (
        <div className="modal-overlay" onClick={closeDetail}>
          <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Ticket {detail.id ? `#TKT-${String(detail.id).padStart(4, '0')}` : ''}</h3>
              <button className="modal-close" onClick={closeDetail}><span className="material-symbols-outlined" style={{ fontSize: 20 }}>close</span></button>
            </div>
            <div className="modal-body">
              {detailLoading || detail.loading ? (
                <p>Cargando...</p>
              ) : (
                <>
                  <p><strong>Asunto:</strong> {detail.subject || '—'}</p>
                  <p>
                    <strong>Estado:</strong>{' '}
                    <span className={`status-badge ${statusClass(detail.status)}`}>{detail.status || '—'}</span>
                    {'  '}
                    <strong>Prioridad:</strong>{' '}
                    <span className={`status-badge ${statusClass(detail.priority)}`}>{detail.priority || '—'}</span>
                  </p>

                  <div className="action-btns" style={{ margin: '12px 0', flexWrap: 'wrap', gap: 8 }}>
                    <button className="btn btn-sm btn-outline" onClick={() => changeStatus('inProgress')}>Marcar en progreso</button>
                    <button className="btn btn-sm btn-outline" onClick={() => changeStatus('resolved')}>Resolver</button>
                    <button className="btn btn-sm btn-outline" onClick={() => changeStatus('closed')}>Cerrar</button>
                  </div>

                  <div className="chat-thread">
                    {(detail.TicketMessages || []).length === 0 && <p>Sin mensajes.</p>}
                    {(detail.TicketMessages || []).map((m) => (
                      <div key={m.id} className="chat-bubble theirs">
                        <div className="cb-header">
                          <strong>{m.from || '—'}</strong>
                          <span>{m.time || ''}</span>
                        </div>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>

                  <div className="chat-input" style={{ marginTop: 12 }}>
                    <textarea
                      rows={3}
                      placeholder="Escribe una respuesta..."
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      style={{ width: '100%', resize: 'vertical' }}
                    />
                    <button className="btn btn-primary btn-sm" onClick={sendReply} disabled={!reply.trim()}>Responder</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OperadorTickets
