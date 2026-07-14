import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

export default function AdminBiometrico() {
  const [stats, setStats] = useState({ totalUsuarios: 0, conBiometrico: 0, porcentajeBiometrico: 0 })
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [removingId, setRemovingId] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get('/admin/biometric/stats')
      setStats({
        totalUsuarios: res.data.totalUsuarios ?? 0,
        conBiometrico: res.data.conBiometrico ?? 0,
        porcentajeBiometrico: res.data.porcentajeBiometrico ?? 0
      })
      setUsuarios(res.data.usuarios ?? [])
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar datos biométricos')
    } finally {
      setLoading(false)
    }
  }

  async function handleRemoveBiometric(userId, userName) {
    if (!window.confirm(`¿Estás seguro de eliminar las credenciales biométricas de ${userName}?`)) {
      return
    }
    try {
      setRemovingId(userId)
      await api.post(`/admin/biometric/${userId}/remove`)
      Toast.success(`Credenciales biométricas de ${userName} eliminadas`)
      fetchData()
    } catch (err) {
      Toast.error(err.response?.data?.message || 'Error al eliminar credenciales')
    } finally {
      setRemovingId(null)
    }
  }

  if (loading) {
    return (
      <div className="dash-page-loading">
        <span className="material-symbols-outlined">hourglass_empty</span>
        <p>Cargando monitoreo biométrico...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dash-page-error">
        <span className="material-symbols-outlined">error</span>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={fetchData}>
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>
            <span className="material-symbols-outlined">fingerprint</span>
            Monitoreo Biométrico
          </h1>
          <p>Estado de las credenciales biométricas de los usuarios</p>
        </div>
        <button className="btn btn-outline" onClick={fetchData}>
          <span className="material-symbols-outlined">refresh</span>
          Actualizar
        </button>
      </div>

      <div className="dash-stats-grid">
        <div className="dash-card stat-card">
          <span className="material-symbols-outlined stat-icon">group</span>
          <div className="stat-content">
            <span className="stat-value">{stats.totalUsuarios}</span>
            <span className="stat-label">Total usuarios</span>
          </div>
        </div>
        <div className="dash-card stat-card">
          <span className="material-symbols-outlined stat-icon">fingerprint</span>
          <div className="stat-content">
            <span className="stat-value">{stats.conBiometrico}</span>
            <span className="stat-label">Con biométrico</span>
          </div>
        </div>
        <div className="dash-card stat-card">
          <span className="material-symbols-outlined stat-icon">percent</span>
          <div className="stat-content">
            <span className="stat-value">{stats.porcentajeBiometrico}%</span>
            <span className="stat-label">% biométrico</span>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Rol</th>
                <th>Empresa</th>
                <th>Último Acceso</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-state">
                    <span className="material-symbols-outlined">person_off</span>
                    No hay usuarios con credenciales biométricas
                  </td>
                </tr>
              ) : (
                usuarios.map(usuario => (
                  <tr key={usuario.id}>
                    <td>
                      <div className="user-cell">
                        <strong>{usuario.nombre}</strong>
                      </div>
                    </td>
                    <td>{usuario.email}</td>
                    <td>
                      <span className="status-badge">{usuario.rol}</span>
                    </td>
                    <td>{usuario.empresa}</td>
                    <td>
                      {usuario.ultimoAcceso
                        ? new Date(usuario.ultimoAcceso).toLocaleString('es-VE', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : '—'}
                    </td>
                    <td>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleRemoveBiometric(usuario.id, usuario.nombre)}
                        disabled={removingId === usuario.id}
                        title="Eliminar credencial biométrica"
                      >
                        <span className="material-symbols-outlined">
                          {removingId === usuario.id ? 'sync' : 'fingerprint_off'}
                        </span>
                        {removingId === usuario.id ? 'Eliminando...' : 'Remover'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
