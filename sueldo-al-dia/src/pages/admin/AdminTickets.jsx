import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const STATUS_LABELS = {
  abierto: 'Abierto',
  en_proceso: 'En Proceso',
  resolved: 'Resuelto',
  closed: 'Cerrado',
}

const PRIORITY_LABELS = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  urgent: 'Urgente',
}

const TYPE_LABELS = {
  empresa: 'Empresa',
  empleado: 'Empleado',
  plataforma: 'Plataforma',
}

function statusBadgeClass(status) {
  if (status === 'resolved' || status === 'closed') return 'status-badge success'
  if (status === 'en_proceso') return 'status-badge warning'
  return 'status-badge error'
}

function truncateId(id) {
  if (!id) return '—'
  const str = String(id)
  return str.length > 8 ? str.slice(0, 8) + '…' : str
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatTime(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
}

export default function AdminTickets() {
  const [tickets, setTickets] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const [filterStatus, setFilterStatus] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [search, setSearch] = useState('')

  const [selectedTicket, setSelectedTicket] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [replying, setReplying] = useState(false)
  const [changingStatus, setChangingStatus] = useState(false)
  const [operators, setOperators] = useState([])
  const [assigningOperator, setAssigningOperator] = useState('')
  const [assigning, setAssigning] = useState(false)

  const fetchTickets = async () => {
    try {
      const params = {}
      if (filterStatus !== 'all') params.status = filterStatus
      if (filterType !== 'all') params.type = filterType
      if (search.trim()) params.search = search.trim()
      const res = await api.get('/admin/tickets', { params })
      setTickets(res.data?.tickets || res.data || [])
    } catch (err) {
      setError('Error al cargar tickets')
      console.error(err)
    }
  }

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/tickets/stats')
      setStats(res.data)
    } catch (err) {
      console.error('Error loading stats', err)
    }
  }

  const fetchOperators = async () => {
    try {
      const res = await api.get('/admin/operators')
      setOperators(res.data?.operators || res.data || [])
    } catch (err) {
      console.error('Error loading operators', err)
    }
  }

  const loadData = async () => {
    setLoading(true)
    setError(null)
    await Promise.all([fetchTickets(), fetchStats(), fetchOperators()])
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    fetchTickets()
  }, [filterStatus, filterType, search])

  const openTicket = (ticket) => {
    setSelectedTicket(ticket)
    setReplyText('')
    setAssigningOperator(ticket.operator_id || '')
  }

  const closeModal = () => {
    setSelectedTicket(null)
    setReplyText('')
  }

  const handleReply = async () => {
    if (!replyText.trim() || !selectedTicket) return
    setReplying(true)
    try {
      await api.post(`/admin/tickets/${selectedTicket.id}/reply`, { text: replyText.trim() })
      setReplyText('')
      setToast({ type: 'success', message: 'Respuesta enviada' })
      const res = await api.get(`/admin/tickets/${selectedTicket.id}`)
      setSelectedTicket(res.data?.ticket || res.data)
      fetchTickets()
      fetchStats()
    } catch (err) {
      setToast({ type: 'error', message: 'Error al responder' })
      console.error(err)
    }
    setReplying(false)
  }

  const handleStatusChange = async (newStatus) => {
    if (!selectedTicket) return
    setChangingStatus(true)
    try {
      await api.patch(`/admin/tickets/${selectedTicket.id}/status`, { status: newStatus })
      setSelectedTicket({ ...selectedTicket, status: newStatus })
      setToast({ type: 'success', message: `Estado cambiado a ${STATUS_LABELS[newStatus]}` })
      fetchTickets()
      fetchStats()
    } catch (err) {
      setToast({ type: 'error', message: 'Error al cambiar estado' })
      console.error(err)
    }
    setChangingStatus(false)
  }

  const handleAssignOperator = async () => {
    if (!selectedTicket) return
    setAssigning(true)
    try {
      await api.patch(`/admin/tickets/${selectedTicket.id}/status`, {
        operator_id: assigningOperator || null,
      })
      setSelectedTicket({ ...selectedTicket, operator_id: assigningOperator })
      setToast({ type: 'success', message: assigningOperator ? 'Operador asignado' : 'Asignación removida' })
      fetchTickets()
    } catch (err) {
      setToast({ type: 'error', message: 'Error al asignar operador' })
      console.error(err)
    }
    setAssigning(false)
  }

  const getOperatorName = (operatorId) => {
    if (!operatorId) return 'Sin asignar'
    const op = operators.find((o) => o.id === operatorId || o.id === Number(operatorId))
    return op ? op.name || op.username : `#${operatorId}`
  }

  return (
    <div style={{ padding: '2rem', maxWidth: 1400, margin: '0 auto' }}>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <h1>
          <span className="material-symbols-outlined" style={{ fontSize: 32, verticalAlign: 'middle', marginRight: 8, color: '#f97316' }}>
            support_agent
          </span>
          Gestión de Tickets y Soporte
        </h1>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total tickets', value: stats?.total ?? '—', icon: 'confirmation_number', color: '#f97316' },
          { label: 'Abiertos', value: stats?.open ?? stats?.abierto ?? '—', icon: 'radio_button_checked', color: '#ef4444' },
          { label: 'En proceso', value: stats?.in_progress ?? stats?.en_proceso ?? '—', icon: 'pending', color: '#f59e0b' },
          { label: 'Resueltos', value: stats?.resolved ?? stats?.resueltos ?? '—', icon: 'check_circle', color: '#10b981' },
          { label: 'Cerrados', value: stats?.closed ?? stats?.cerrados ?? '—', icon: 'archive', color: '#6b7280' },
        ].map((s) => (
          <div key={s.label} className="dash-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 36, color: s.color }}>
              {s.icon}
            </span>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1f2937' }}>{s.value}</div>
              <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="dash-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#6b7280' }}>filter_list</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', borderRadius: 6, border: '1px solid #d1d5db', fontSize: '0.85rem', background: '#fff' }}
          >
            <option value="all">Todos los estados</option>
            <option value="abierto">Abierto</option>
            <option value="en_proceso">En Proceso</option>
            <option value="resolved">Resuelto</option>
            <option value="closed">Cerrado</option>
          </select>
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          style={{ padding: '0.5rem 0.75rem', borderRadius: 6, border: '1px solid #d1d5db', fontSize: '0.85rem', background: '#fff' }}
        >
          <option value="all">Todos los tipos</option>
          <option value="empresa">Empresa</option>
          <option value="empleado">Empleado</option>
          <option value="plataforma">Plataforma</option>
        </select>

        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <span className="material-symbols-outlined" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 20, color: '#9ca3af' }}>
            search
          </span>
          <input
            type="text"
            placeholder="Buscar por asunto, empresa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem 0.5rem 2.25rem',
              borderRadius: 6,
              border: '1px solid #d1d5db',
              fontSize: '0.85rem',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="dash-card" style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: '0.5rem', animation: 'spin 1s linear infinite' }}>
            progress_activity
          </span>
          Cargando tickets...
        </div>
      ) : error ? (
        <div className="dash-card" style={{ padding: '3rem', textAlign: 'center', color: '#ef4444' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: '0.5rem' }}>error</span>
          {error}
          <div style={{ marginTop: '1rem' }}>
            <button className="btn btn-primary" onClick={loadData}>
              Reintentar
            </button>
          </div>
        </div>
      ) : tickets.length === 0 ? (
        <div className="dash-card" style={{ padding: '3rem', textAlign: 'center', color: '#6b7280' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: '0.5rem' }}>inbox</span>
          No se encontraron tickets
        </div>
      ) : (
        <div className="dash-card dash-table-wrapper" style={{ overflow: 'hidden' }}>
          <table className="dash-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Asunto</th>
                <th>Empresa</th>
                <th>Tipo</th>
                <th>Estado</th>
                <th>Prioridad</th>
                <th>Operador</th>
                <th>Mensajes</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => openTicket(t)}
                  style={{ cursor: 'pointer', transition: 'background 0.15s' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f9fafb')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                >
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#6b7280' }}>{truncateId(t.id)}</td>
                  <td style={{ fontWeight: 600 }}>{t.subject || t.asunto || '—'}</td>
                  <td>{t.company || t.empresa || '—'}</td>
                  <td>
                    <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>{TYPE_LABELS[t.type || t.tipo] || t.type || '—'}</span>
                  </td>
                  <td>
                    <span className={statusBadgeClass(t.status)}>
                      {STATUS_LABELS[t.status] || t.status}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.8rem', color: t.priority === 'urgent' || t.priority === 'high' ? '#ef4444' : '#6b7280', fontWeight: t.priority === 'urgent' ? 700 : 400 }}>
                      {PRIORITY_LABELS[t.priority] || t.priority || '—'}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.8rem' }}>{getOperatorName(t.operator_id)}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ background: '#f3f4f6', borderRadius: 12, padding: '2px 8px', fontSize: '0.8rem', fontWeight: 600 }}>
                      {t.messages_count ?? t.message_count ?? '—'}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#6b7280', whiteSpace: 'nowrap' }}>{formatDate(t.created_at || t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selectedTicket && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(2px)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div
            className="dash-card"
            style={{
              width: '100%',
              maxWidth: 720,
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 12,
              overflow: 'hidden',
              margin: '1rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fafafa' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>{selectedTicket.subject || selectedTicket.asunto || 'Ticket'}</h2>
                <span style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#6b7280' }}>ID: {truncateId(selectedTicket.id)}</span>
              </div>
              <button
                onClick={closeModal}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, borderRadius: 6 }}
                title="Cerrar"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 24, color: '#6b7280' }}>close</span>
              </button>
            </div>

            {/* Modal Body - scrollable */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.5rem' }}>
              {/* Ticket Info */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem 1.5rem', marginBottom: '1.25rem' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5 }}>Estado</div>
                  <span className={statusBadgeClass(selectedTicket.status)} style={{ marginTop: 4 }}>
                    {STATUS_LABELS[selectedTicket.status] || selectedTicket.status}
                  </span>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5 }}>Prioridad</div>
                  <span style={{ fontWeight: 600, color: selectedTicket.priority === 'urgent' || selectedTicket.priority === 'high' ? '#ef4444' : '#374151' }}>
                    {PRIORITY_LABELS[selectedTicket.priority] || selectedTicket.priority || '—'}
                  </span>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5 }}>Empresa</div>
                  <span style={{ fontWeight: 500 }}>{selectedTicket.company || selectedTicket.empresa || '—'}</span>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5 }}>Tipo</div>
                  <span style={{ fontWeight: 500 }}>{TYPE_LABELS[selectedTicket.type || selectedTicket.tipo] || selectedTicket.type || '—'}</span>
                </div>
              </div>

              {/* Assign Operator */}
              <div style={{ marginBottom: '1.25rem', padding: '0.75rem 1rem', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5, marginBottom: '0.5rem' }}>
                  Asignar operador
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <select
                    value={assigningOperator}
                    onChange={(e) => setAssigningOperator(e.target.value)}
                    style={{ flex: 1, padding: '0.45rem 0.6rem', borderRadius: 6, border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                  >
                    <option value="">Sin asignar</option>
                    {operators.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name || op.username || `#${op.id}`}
                      </option>
                    ))}
                  </select>
                  <button
                    className="btn btn-primary"
                    onClick={handleAssignOperator}
                    disabled={assigning}
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                  >
                    {assigning ? '...' : 'Asignar'}
                  </button>
                </div>
              </div>

              {/* Message History */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5, marginBottom: '0.75rem' }}>
                  Historial de mensajes
                </div>
                <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {(selectedTicket.messages || []).length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#9ca3af', padding: '1.5rem', fontSize: '0.85rem' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 32, display: 'block', marginBottom: 4 }}>chat_bubble_outline</span>
                      No hay mensajes aún
                    </div>
                  ) : (
                    selectedTicket.messages.map((msg, idx) => (
                      <div
                        key={msg.id || idx}
                        style={{
                          padding: '0.75rem 1rem',
                          borderRadius: 8,
                          background: msg.is_operator || msg.role === 'operator' || msg.role === 'admin' ? '#fff7ed' : '#f9fafb',
                          border: '1px solid',
                          borderColor: msg.is_operator || msg.role === 'operator' || msg.role === 'admin' ? '#fed7aa' : '#e5e7eb',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.8rem', color: msg.is_operator || msg.role === 'operator' || msg.role === 'admin' ? '#c2410c' : '#374151' }}>
                            <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 4 }}>
                              {(msg.is_operator || msg.role === 'operator' || msg.role === 'admin') ? 'support_agent' : 'person'}
                            </span>
                            {msg.sender || msg.author || 'Usuario'}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                            {formatDate(msg.created_at || msg.createdAt)} {formatTime(msg.created_at || msg.createdAt)}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#374151', lineHeight: 1.5 }}>{msg.text || msg.content || msg.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Reply */}
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5, marginBottom: '0.5rem' }}>
                  Responder
                </div>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Escribe tu respuesta..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: 8,
                    border: '1px solid #d1d5db',
                    fontSize: '0.85rem',
                    resize: 'vertical',
                    outline: 'none',
                    fontFamily: 'inherit',
                  }}
                />
                <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn btn-primary"
                    onClick={handleReply}
                    disabled={replying || !replyText.trim()}
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    {replying ? (
                      <>
                        <span className="material-symbols-outlined" style={{ fontSize: 18, animation: 'spin 1s linear infinite' }}>progress_activity</span>
                        Enviando...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
                        Responder
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer - Status Actions */}
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #e5e7eb', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', background: '#fafafa' }}>
              <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 600, letterSpacing: 0.5, width: '100%', marginBottom: 4 }}>
                Cambiar estado
              </span>
              {[
                { status: 'abierto', label: 'Abrir', icon: 'radio_button_checked', color: '#ef4444', bg: '#fef2f2' },
                { status: 'en_proceso', label: 'En Proceso', icon: 'pending', color: '#f59e0b', bg: '#fffbeb' },
                { status: 'resolved', label: 'Resuelto', icon: 'check_circle', color: '#10b981', bg: '#ecfdf5' },
                { status: 'closed', label: 'Cerrado', icon: 'archive', color: '#6b7280', bg: '#f9fafb' },
              ].map((s) => (
                <button
                  key={s.status}
                  className="btn btn-outline"
                  disabled={changingStatus || selectedTicket.status === s.status}
                  onClick={() => handleStatusChange(s.status)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: '0.8rem',
                    padding: '0.4rem 0.85rem',
                    opacity: selectedTicket.status === s.status ? 0.4 : 1,
                    borderColor: s.color,
                    color: s.color,
                    background: selectedTicket.status === s.status ? s.bg : 'transparent',
                    cursor: selectedTicket.status === s.status ? 'default' : 'pointer',
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{s.icon}</span>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
