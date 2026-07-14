import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

function AdminImpersonacion() {
  const [users, setUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const [impersonating, setImpersonating] = useState(false)
  const [impersonationToken, setImpersonationToken] = useState(null)

  const fetchUsers = () => {
    setError('')
    setLoading(true)
    api.get('/admin/users')
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : res.data.users || []
        setUsers(data)
        setFilteredUsers(data)
      })
      .catch(err => {
        const msg = err.response?.data?.error || 'No se pudieron cargar los usuarios.'
        setError(msg)
        setToast({ type: 'error', msg })
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [])

  useEffect(() => {
    if (!search.trim()) {
      setFilteredUsers(users)
      return
    }
    const q = search.toLowerCase()
    setFilteredUsers(
      users.filter(u =>
        (u.name || u.nombre || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.rol || '').toLowerCase().includes(q) ||
        (u.empresa || u.company || '').toLowerCase().includes(q)
      )
    )
  }, [search, users])

  const handleSelectUser = (user) => {
    setSelectedUser(user)
    setShowConfirm(true)
    setImpersonationToken(null)
  }

  const handleImpersonate = () => {
    if (!selectedUser) return
    setImpersonating(true)
    api.post(`/admin/impersonate/${selectedUser.id}`)
      .then(res => {
        const token = res.data.token || res.data.impersonationToken || res.data.impersonation_token
        setImpersonationToken(token)
        setShowConfirm(false)
        setToast({ type: 'success', msg: `Sesión iniciada como ${selectedUser.name || selectedUser.nombre}.` })
      })
      .catch(err => {
        const msg = err.response?.data?.error || 'Error al iniciar impersonación.'
        setToast({ type: 'error', msg })
      })
      .finally(() => setImpersonating(false))
  }

  const handleCancelImpersonation = () => {
    setSelectedUser(null)
    setImpersonationToken(null)
  }

  const getRolBadge = (rol) => {
    const styles = {
      super_admin: { bg: '#ede9fe', color: '#7c3aed' },
      admin: { bg: '#dbeafe', color: '#2563eb' },
      manager: { bg: '#fef3c7', color: '#d97706' },
      employee: { bg: '#dcfce7', color: '#16a34a' },
      operador: { bg: '#d1fae5', color: '#059669' }
    }
    const s = styles[rol] || { bg: '#f3f4f6', color: '#6b7280' }
    return (
      <span className="status-badge" style={{ background: s.bg, color: s.color }}>
        {rol?.replace('_', ' ') || 'Sin rol'}
      </span>
    )
  }

  const getEstadoBadge = (estado) => {
    const s = String(estado || '').toLowerCase()
    if (s === 'activo' || s === 'active') {
      return <span className="status-badge" style={{ background: '#dcfce7', color: '#166534' }}>Activo</span>
    }
    if (s === 'suspendido' || s === 'suspended') {
      return <span className="status-badge" style={{ background: '#fee2e2', color: '#991b1b' }}>Suspendido</span>
    }
    if (s === 'inactivo' || s === 'inactive') {
      return <span className="status-badge" style={{ background: '#f3f4f6', color: '#6b7280' }}>Inactivo</span>
    }
    return <span className="status-badge" style={{ background: '#f3f4f6', color: '#6b7280' }}>{estado || '—'}</span>
  }

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.msg} onClose={() => setToast(null)} />}

      {/* Impersonation Warning Banner */}
      <div style={{
        background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 12,
        padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, background: '#fee2e2',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>
          <span className="material-symbols-outlined" style={{ color: '#dc2626', fontSize: 26 }}>warning</span>
        </div>
        <div>
          <strong style={{ color: '#991b1b', fontSize: 14 }}>Impersonación de Usuarios — Acceso Registrado</strong>
          <p style={{ margin: '2px 0 0', fontSize: 13, color: '#b91c1c' }}>
            Todas las sesiones de impersonación quedan registradas en el log de auditoría. Incluye usuario admin, usuario objetivo, timestamp y acciones realizadas.
          </p>
        </div>
      </div>

      <div className="dash-page-header">
        <div>
          <h1>Impersonación de Usuarios</h1>
          <p className="dash-page-sub">Accede temporalmente a una cuenta de usuario para soporte y diagnóstico</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-outline btn-sm" onClick={fetchUsers} disabled={loading}>
            <span className="material-symbols-outlined" style={{ fontSize: 18, animation: loading ? 'spin 1s linear infinite' : 'none' }}>refresh</span>
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, marginBottom: '1rem' }}>
          {error}{' '}
          <button className="btn btn-sm btn-outline" style={{ marginLeft: 8, borderColor: '#dc2626', color: '#dc2626' }} onClick={fetchUsers}>Reintentar</button>
        </div>
      )}

      {/* Active Impersonation Session */}
      {impersonationToken && selectedUser && (
        <div className="dash-card" style={{
          padding: 24, marginBottom: 20,
          background: 'linear-gradient(135deg, #059669 0%, #16a34a 100%)',
          border: '1px solid #16a34a', color: '#fff'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,255,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: 28 }}>swap_horiz</span>
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>Sesión de Impersonación Activa</div>
                <div style={{ fontSize: 14, opacity: 0.9, marginTop: 4 }}>
                  Conectado como <strong>{selectedUser.name || selectedUser.nombre}</strong> ({selectedUser.email})
                </div>
                <div style={{ fontSize: 12, opacity: 0.75, marginTop: 2, fontFamily: 'monospace' }}>
                  Token: {impersonationToken.substring(0, 32)}...
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <a
                href={`/auth/impersonate?token=${impersonationToken}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '10px 20px', borderRadius: 10, background: '#fff',
                  color: '#059669', fontWeight: 600, fontSize: 14, textDecoration: 'none'
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>open_in_new</span>
                Abrir Sesión
              </a>
              <button
                className="btn btn-outline btn-sm"
                onClick={handleCancelImpersonation}
                style={{ borderColor: 'rgba(255,255,255,0.4)', color: '#fff', background: 'rgba(255,255,255,0.1)' }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="dash-card" style={{ padding: 16, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="material-symbols-outlined" style={{ fontSize: 22, color: '#9a3412' }}>search</span>
        <input
          type="text"
          placeholder="Buscar por nombre, email, rol o empresa..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            flex: 1, border: 'none', outline: 'none', fontSize: 14,
            color: '#431407', background: 'transparent', fontFamily: 'inherit'
          }}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            style={{
              border: 'none', background: 'none', cursor: 'pointer', padding: 4,
              display: 'flex', alignItems: 'center'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#9a3412' }}>close</span>
          </button>
        )}
        <span style={{ fontSize: 12, color: '#9a3412', whiteSpace: 'nowrap' }}>
          {filteredUsers.length} usuario{filteredUsers.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Users Table */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="dash-card" style={{ padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: 28, animation: 'spin 1.2s linear infinite' }}>progress_activity</span>
            </div>
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="dash-card" style={{ padding: 48, textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#fdba74' }}>person_search</span>
          <p style={{ color: '#9a3412', marginTop: 12, fontSize: 14 }}>
            {search ? 'No se encontraron usuarios con ese criterio de búsqueda.' : 'No hay usuarios disponibles para impersonar.'}
          </p>
        </div>
      ) : (
        <div className="dash-card" style={{ overflow: 'hidden' }}>
          <div className="dash-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="dash-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Usuario</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Empresa</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rol</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Estado</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user, idx) => (
                  <tr
                    key={user.id || idx}
                    style={{
                      borderTop: '1px solid #f3f4f6',
                      cursor: 'pointer',
                      transition: 'background 0.15s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = '#fff7ed'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%',
                          background: '#fff7ed',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 14, fontWeight: 600, color: '#f97316', flexShrink: 0
                        }}>
                          {(user.name || user.nombre || '?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600, color: '#1f2937' }}>{user.name || user.nombre}</div>
                          {user.id && <div style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace' }}>ID: {user.id}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280' }}>{user.email}</td>
                    <td style={{ padding: '12px 16px', fontSize: 14, color: '#1f2937', fontWeight: 500 }}>
                      {user.empresa || user.company || '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>{getRolBadge(user.rol || user.role)}</td>
                    <td style={{ padding: '12px 16px' }}>{getEstadoBadge(user.estado || user.status || 'activo')}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleSelectUser(user)}
                        disabled={impersonating}
                        style={{ fontSize: 12 }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>login</span>
                        Impersonar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirm && selectedUser && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999, padding: 24
          }}
          onClick={() => !impersonating && setShowConfirm(false)}
        >
          <div
            className="dash-card"
            style={{
              padding: 0, maxWidth: 480, width: '100%', overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              padding: '20px 24px', borderBottom: '1px solid #e5e7eb',
              display: 'flex', alignItems: 'center', gap: 12
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12, background: '#fef3c7',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <span className="material-symbols-outlined" style={{ color: '#d97706', fontSize: 24 }}>warning</span>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#1f2937' }}>Confirmar Impersonación</h3>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>Esta acción quedará registrada en auditoría</p>
              </div>
            </div>

            {/* Modal Body */}
            <div style={{ padding: 24 }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 14, padding: 16,
                background: '#fff7ed', borderRadius: 12, marginBottom: 16
              }}>
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: '#ffedd5',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, fontWeight: 700, color: '#f97316', flexShrink: 0
                }}>
                  {(selectedUser.name || selectedUser.nombre || '?').charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#431407' }}>{selectedUser.name || selectedUser.nombre}</div>
                  <div style={{ fontSize: 13, color: '#9a3412' }}>{selectedUser.email}</div>
                  <div style={{ fontSize: 12, color: '#c2410c', marginTop: 4 }}>
                    {selectedUser.empresa || selectedUser.company || 'Sin empresa'} · {getRolBadge(selectedUser.rol || selectedUser.role)}
                  </div>
                </div>
              </div>

              <div style={{
                background: '#fef2f2', borderRadius: 10, padding: 14, border: '1px solid #fecaca',
                display: 'flex', alignItems: 'flex-start', gap: 10
              }}>
                <span className="material-symbols-outlined" style={{ color: '#dc2626', fontSize: 20, marginTop: 1 }}>info</span>
                <div style={{ fontSize: 13, color: '#991b1b', lineHeight: 1.5 }}>
                  <strong>¿Estás seguro?</strong> Al confirmar, se generará un token de impersonación que te permitirá operar como este usuario.
                  Todas las acciones realizadas quedarán registradas bajo tu cuenta de administrador.
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{
              padding: '16px 24px', borderTop: '1px solid #e5e7eb',
              display: 'flex', justifyContent: 'flex-end', gap: 10, background: '#f9fafb'
            }}>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setShowConfirm(false)}
                disabled={impersonating}
              >
                Cancelar
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleImpersonate}
                disabled={impersonating}
                style={{ background: '#dc2626', borderColor: '#dc2626' }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18, animation: impersonating ? 'spin 1s linear infinite' : 'none' }}>
                  {impersonating ? 'progress_activity' : 'swap_horiz'}
                </span>
                {impersonating ? 'Iniciando...' : 'Confirmar Impersonación'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

export default AdminImpersonacion
