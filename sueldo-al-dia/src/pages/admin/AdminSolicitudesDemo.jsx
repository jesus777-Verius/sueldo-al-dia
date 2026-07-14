import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const STATUS_CONFIG = {
  pendiente: { label: 'Pendiente', color: '#f59e0b', bg: '#fef3c7', icon: 'schedule' },
  contactado: { label: 'Contactado', color: '#3b82f6', bg: '#dbeafe', icon: 'phone_in_talk' },
  convertido: { label: 'Convertido', color: '#22c55e', bg: '#dcfce7', icon: 'check_circle' },
}

function getStatusBadge(status) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pendiente
  return (
    <span
      className="status-badge"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '4px 10px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 600,
        backgroundColor: config.bg,
        color: config.color,
      }}
    >
      <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>
        {config.icon}
      </span>
      {config.label}
    </span>
  )
}

function formatRelativeTime(dateStr) {
  if (!dateStr) return 'Sin actividad'
  const now = new Date()
  const then = new Date(dateStr)
  const diffMs = now - then
  const diffMin = Math.floor(diffMs / 60000)
  const diffHrs = Math.floor(diffMin / 60)
  const diffDays = Math.floor(diffHrs / 24)
  if (diffMin < 1) return 'Ahora mismo'
  if (diffMin < 60) return `Hace ${diffMin} min`
  if (diffHrs < 24) return `Hace ${diffHrs}h`
  if (diffDays < 30) return `Hace ${diffDays}d`
  return then.toLocaleDateString('es-AR')
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function AdminSolicitudesDemo() {
  const [solicitudes, setSolicitudes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('todas')
  const [selected, setSelected] = useState(null)
  const [detailNotes, setDetailNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const fetchSolicitudes = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get('/admin/demo-requests')
      setSolicitudes(res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar las solicitudes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSolicitudes()
  }, [])

  const stats = {
    total: solicitudes.length,
    pendientes: solicitudes.filter((s) => s.status === 'pendiente').length,
    contactadas: solicitudes.filter((s) => s.status === 'contactado').length,
    convertidas: solicitudes.filter((s) => s.status === 'convertido').length,
  }

  const filtered =
    activeTab === 'todas'
      ? solicitudes
      : solicitudes.filter((s) => s.status === activeTab.replace('s', '').replace('contactadas', 'contactado').replace('convertidas', 'convertido'))

  const openDetail = (sol) => {
    setSelected(sol)
    setDetailNotes(sol.notes || '')
  }

  const closeDetail = () => {
    setSelected(null)
    setDetailNotes('')
  }

  const updateSolicitud = async (newStatus) => {
    if (!selected) return
    setSaving(true)
    try {
      await api.patch(`/admin/demo-requests/${selected.id}`, {
        status: newStatus,
        notes: detailNotes,
      })
      setSolicitudes((prev) =>
        prev.map((s) =>
          s.id === selected.id
            ? { ...s, status: newStatus, notes: detailNotes, updated_at: new Date().toISOString() }
            : s
        )
      )
      setSelected((prev) => ({
        ...prev,
        status: newStatus,
        notes: detailNotes,
        updated_at: new Date().toISOString(),
      }))
      setToast({ type: 'success', message: 'Estado actualizado correctamente' })
    } catch (err) {
      setToast({ type: 'error', message: 'Error al actualizar el estado' })
    } finally {
      setSaving(false)
    }
  }

  const saveNotes = async () => {
    if (!selected) return
    setSaving(true)
    try {
      await api.patch(`/admin/demo-requests/${selected.id}`, {
        status: selected.status,
        notes: detailNotes,
      })
      setSolicitudes((prev) =>
        prev.map((s) =>
          s.id === selected.id
            ? { ...s, notes: detailNotes, updated_at: new Date().toISOString() }
            : s
        )
      )
      setSelected((prev) => ({
        ...prev,
        notes: detailNotes,
        updated_at: new Date().toISOString(),
      }))
      setToast({ type: 'success', message: 'Notas guardadas correctamente' })
    } catch (err) {
      setToast({ type: 'error', message: 'Error al guardar las notas' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#6366f1', animation: 'spin 1s linear infinite' }}>
            progress_activity
          </span>
          <p style={{ marginTop: '12px', color: '#6b7280' }}>Cargando solicitudes...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#ef4444' }}>error</span>
          <p style={{ marginTop: '12px', color: '#ef4444', fontWeight: 600 }}>{error}</p>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={fetchSolicitudes}>
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      {/* Header */}
      <div className="dash-page-header" style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <span className="material-symbols-outlined" style={{ fontSize: '32px', color: '#6366f1' }}>
          demo
        </span>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>Gestión de Solicitudes de Demo</h1>
          <p style={{ margin: 0, color: '#6b7280', fontSize: '0.875rem' }}>Administra las solicitudes de demo de nuevos clientes</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        {[
          { label: 'Total solicitudes', value: stats.total, icon: 'summarize', color: '#6366f1' },
          { label: 'Pendientes', value: stats.pendientes, icon: 'schedule', color: '#f59e0b' },
          { label: 'Contactadas', value: stats.contactadas, icon: 'phone_in_talk', color: '#3b82f6' },
          { label: 'Convertidas', value: stats.convertidas, icon: 'check_circle', color: '#22c55e' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="dash-card"
            style={{
              padding: '20px',
              borderRadius: '12px',
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: `${stat.color}15`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '24px', color: stat.color }}>
                {stat.icon}
              </span>
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {stat.label}
              </p>
              <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#111827' }}>{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {[
          { key: 'todas', label: 'Todas' },
          { key: 'pendientes', label: 'Pendientes' },
          { key: 'contactadas', label: 'Contactadas' },
          { key: 'convertidas', label: 'Convertidas' },
        ].map((tab) => (
          <button
            key={tab.key}
            className={activeTab === tab.key ? 'btn btn-primary' : 'btn btn-outline'}
            onClick={() => setActiveTab(tab.key)}
            style={{ textTransform: 'capitalize' }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div
          className="dash-card"
          style={{
            padding: '48px',
            textAlign: 'center',
            backgroundColor: '#fff',
            borderRadius: '12px',
            border: '1px solid #e5e7eb',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '48px', color: '#d1d5db' }}>inbox</span>
          <p style={{ marginTop: '12px', color: '#6b7280' }}>No hay solicitudes {activeTab !== 'todas' ? 'con este filtro' : ''}</p>
        </div>
      ) : (
        <div className="dash-card" style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div className="dash-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
                  {['Nombre', 'Empresa', 'Email', 'Cargo', 'Mensaje', 'Fecha', 'Estado', 'Última actualización'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: '#6b7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((sol) => (
                  <tr
                    key={sol.id}
                    onClick={() => openDetail(sol)}
                    style={{
                      borderBottom: '1px solid #f3f4f6',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f9fafb')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '14px 16px', fontWeight: 500, fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: '#ede9fe',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#6366f1',
                            flexShrink: 0,
                          }}
                        >
                          {sol.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        {sol.name || '-'}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '0.875rem', color: '#374151' }}>{sol.company || '-'}</td>
                    <td style={{ padding: '14px 16px', fontSize: '0.875rem', color: '#6b7280' }}>{sol.email || '-'}</td>
                    <td style={{ padding: '14px 16px', fontSize: '0.875rem', color: '#374151' }}>{sol.position || '-'}</td>
                    <td
                      style={{
                        padding: '14px 16px',
                        fontSize: '0.875rem',
                        color: '#6b7280',
                        maxWidth: '200px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={sol.message}
                    >
                      {sol.message || '-'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '0.875rem', color: '#6b7280', whiteSpace: 'nowrap' }}>
                      {formatDate(sol.created_at)}
                    </td>
                    <td style={{ padding: '14px 16px' }}>{getStatusBadge(sol.status)}</td>
                    <td style={{ padding: '14px 16px', fontSize: '0.8rem', color: '#9ca3af', whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>schedule</span>
                        {formatRelativeTime(sol.updated_at)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDetail()
          }}
        >
          <div
            style={{
              backgroundColor: '#fff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '560px',
              maxHeight: '90vh',
              overflow: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '24px 24px 0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Detalle de Solicitud</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#9ca3af' }}>
                  ID: {selected.id}
                </p>
              </div>
              <button
                onClick={closeDetail}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '8px',
                  display: 'flex',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '24px', color: '#6b7280' }}>close</span>
              </button>
            </div>

            <div style={{ padding: '20px 24px 24px' }}>
              {/* Status Badge */}
              <div style={{ marginBottom: '20px' }}>
                {getStatusBadge(selected.status)}
                <span
                  style={{
                    marginLeft: '12px',
                    fontSize: '0.8rem',
                    color: '#9ca3af',
                  }}
                >
                  Última actualización: {formatRelativeTime(selected.updated_at)}
                </span>
              </div>

              {/* Contact Info */}
              <div
                style={{
                  backgroundColor: '#f9fafb',
                  borderRadius: '12px',
                  padding: '16px',
                  marginBottom: '16px',
                }}
              >
                <h3 style={{ margin: '0 0 12px', fontSize: '0.8rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Información de contacto
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  {[
                    { label: 'Nombre', value: selected.name, icon: 'person' },
                    { label: 'Email', value: selected.email, icon: 'email' },
                    { label: 'Empresa', value: selected.company, icon: 'business' },
                    { label: 'Cargo', value: selected.position, icon: 'badge' },
                  ].map((field) => (
                    <div key={field.label}>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: '12px', verticalAlign: 'middle', marginRight: '4px' }}>
                          {field.icon}
                        </span>
                        {field.label}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.875rem', color: '#111827', fontWeight: 500 }}>
                        {field.value || '-'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Message */}
              <div style={{ marginBottom: '16px' }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '0.8rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '14px', verticalAlign: 'middle', marginRight: '4px' }}>
                    chat_bubble_outline
                  </span>
                  Mensaje
                </h3>
                <div
                  style={{
                    backgroundColor: '#f9fafb',
                    borderRadius: '8px',
                    padding: '12px',
                    fontSize: '0.875rem',
                    color: '#374151',
                    lineHeight: 1.6,
                  }}
                >
                  {selected.message || 'Sin mensaje'}
                </div>
              </div>

              {/* Notes */}
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '0.8rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '14px', verticalAlign: 'middle', marginRight: '4px' }}>
                    note_alt
                  </span>
                  Notas internas
                </h3>
                <textarea
                  value={detailNotes}
                  onChange={(e) => setDetailNotes(e.target.value)}
                  placeholder="Agregar notas sobre esta solicitud..."
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    outline: 'none',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#6366f1')}
                  onBlur={(e) => (e.target.style.borderColor = '#e5e7eb')}
                />
                <button
                  className="btn btn-primary"
                  onClick={saveNotes}
                  disabled={saving}
                  style={{ marginTop: '8px' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '16px', verticalAlign: 'middle', marginRight: '4px' }}>
                    save
                  </span>
                  Guardar notas
                </button>
              </div>

              {/* Status Actions */}
              <div>
                <h3 style={{ margin: '0 0 10px', fontSize: '0.8rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Cambiar estado
                </h3>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <button
                      key={key}
                      className={selected.status === key ? 'btn btn-primary' : 'btn btn-outline'}
                      disabled={saving || selected.status === key}
                      onClick={() => updateSolicitud(key)}
                      style={{
                        opacity: selected.status === key ? 1 : 0.7,
                        ...(selected.status === key
                          ? { backgroundColor: config.color, borderColor: config.color }
                          : {}),
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '16px', verticalAlign: 'middle', marginRight: '4px' }}>
                        {config.icon}
                      </span>
                      {config.label}
                      {selected.status === key && (
                        <span style={{ marginLeft: '4px', fontSize: '0.7rem' }}>(actual)</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Metadata */}
              <div
                style={{
                  marginTop: '20px',
                  paddingTop: '16px',
                  borderTop: '1px solid #f3f4f6',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.75rem',
                  color: '#9ca3af',
                }}
              >
                <span>Creado: {formatDate(selected.created_at)}</span>
                <span>Actualizado: {formatDate(selected.updated_at)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
