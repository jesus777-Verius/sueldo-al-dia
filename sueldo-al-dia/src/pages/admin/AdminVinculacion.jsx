import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const STATUS_OPTIONS = ['Todos', 'Pendiente', 'Aprobada', 'Rechazada']

const statusColor = (s) => {
  if (s === 'Aprobada') return '#16a34a'
  if (s === 'Rechazada') return '#dc2626'
  return '#d97706'
}

export default function AdminVinculacion() {
  const [solicitudes, setSolicitudes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filtro, setFiltro] = useState('Todos')
  const [actionLoading, setActionLoading] = useState(null)
  const [toast, setToast] = useState(null)

  const fetchSolicitudes = async () => {
    try {
      setLoading(true)
      setError(null)
      const { data } = await api.get('/admin/vinculacion')
      setSolicitudes(Array.isArray(data) ? data : data.solicitudes || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar solicitudes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSolicitudes()
  }, [])

  const handleAction = async (id, status) => {
    try {
      setActionLoading(id)
      await api.patch(`/admin/vinculacion/${id}`, { status })
      setSolicitudes((prev) =>
        prev.map((s) => (s.id === id || s._id === id ? { ...s, estado: status } : s))
      )
      setToast({ type: 'success', message: `Solicitud ${status.toLowerCase()} correctamente` })
    } catch (err) {
      setToast({ type: 'error', message: err.response?.data?.message || 'Error al actualizar' })
    } finally {
      setActionLoading(null)
    }
  }

  const filtradas =
    filtro === 'Todos' ? solicitudes : solicitudes.filter((s) => s.estado === filtro)

  const total = solicitudes.length
  const pendientes = solicitudes.filter((s) => s.estado === 'Pendiente').length
  const aprobadas = solicitudes.filter((s) => s.estado === 'Aprobada').length
  const rechazadas = solicitudes.filter((s) => s.estado === 'Rechazada').length

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1>Gestión de Solicitudes de Vinculación</h1>
          <p style={{ color: '#6b7280', margin: 0 }}>Administra las solicitudes de vínculo empleado-empresa</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="dash-card" style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#6366f1' }}>summarize</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4 }}>{total}</div>
          <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Total</div>
        </div>
        <div className="dash-card" style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#d97706' }}>pending</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4, color: '#d97706' }}>{pendientes}</div>
          <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Pendientes</div>
        </div>
        <div className="dash-card" style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#16a34a' }}>check_circle</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4, color: '#16a34a' }}>{aprobadas}</div>
          <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Aprobadas</div>
        </div>
        <div className="dash-card" style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#dc2626' }}>cancel</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4, color: '#dc2626' }}>{rechazadas}</div>
          <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Rechazadas</div>
        </div>
      </div>

      <div className="dash-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span className="material-symbols-outlined" style={{ color: '#6b7280' }}>filter_list</span>
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              className={`btn ${filtro === s ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFiltro(s)}
              style={{ fontSize: '0.85rem', padding: '0.35rem 0.9rem' }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="dash-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: '#6366f1', animation: 'spin 1s linear infinite' }}>progress_activity</span>
          <p style={{ color: '#6b7280', marginTop: '0.75rem' }}>Cargando solicitudes...</p>
        </div>
      ) : error ? (
        <div className="dash-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: '#dc2626' }}>error</span>
          <p style={{ color: '#dc2626', marginTop: '0.75rem' }}>{error}</p>
          <button className="btn btn-primary" onClick={fetchSolicitudes} style={{ marginTop: '0.75rem' }}>
            Reintentar
          </button>
        </div>
      ) : (
        <div className="dash-card">
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Empleado</th>
                  <th>Email</th>
                  <th>Empresa</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                  <th style={{ textAlign: 'center' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                      No hay solicitudes para mostrar
                    </td>
                  </tr>
                ) : (
                  filtradas.map((sol) => {
                    const id = sol.id || sol._id
                    const isPendiente = sol.estado === 'Pendiente'
                    return (
                      <tr key={id}>
                        <td style={{ fontWeight: 500 }}>{sol.empleadoNombre || sol.empleado?.nombre || '—'}</td>
                        <td style={{ color: '#6b7280' }}>{sol.email || sol.empleado?.email || '—'}</td>
                        <td>{sol.empresaNombre || sol.empresa?.nombre || '—'}</td>
                        <td>
                          <span
                            className="status-badge"
                            style={{ color: statusColor(sol.estado) }}
                          >
                            {sol.estado}
                          </span>
                        </td>
                        <td style={{ color: '#6b7280', fontSize: '0.85rem' }}>
                          {sol.fecha ? new Date(sol.fecha).toLocaleDateString('es-PE') : '—'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {isPendiente ? (
                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                              <button
                                className="btn btn-primary"
                                style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem' }}
                                disabled={actionLoading === id}
                                onClick={() => handleAction(id, 'Aprobada')}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 2 }}>check</span>
                                Aprobar
                              </button>
                              <button
                                className="btn btn-outline"
                                style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem', color: '#dc2626', borderColor: '#dc2626' }}
                                disabled={actionLoading === id}
                                onClick={() => handleAction(id, 'Rechazada')}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 2 }}>close</span>
                                Rechazar
                              </button>
                            </div>
                          ) : (
                            <span style={{ color: '#9ca3af', fontSize: '0.8rem' }}>—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
