import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const rolesInfo = [
  { role: 'Administrador', icon: 'admin_panel_settings', color: '#ea580c', bg: 'linear-gradient(135deg, #ffedd5, #fed7aa)', desc: 'Acceso completo al panel, finanzas y configuración' },
  { role: 'RRHH', icon: 'badge', color: '#059669', bg: 'linear-gradient(135deg, #d1fae5, #a7f3d0)', desc: 'Gestión de empleados y visualización de reportes' },
  { role: 'Visualizador', icon: 'visibility', color: '#7c3aed', bg: 'linear-gradient(135deg, #ede9fe, #ddd6fe)', desc: 'Solo lectura de reportes y dashboard principal' },
]

const roleColors = { Administrador: '#ea580c', RRHH: '#059669', Visualizador: '#7c3aed' }
const roleBg = { Administrador: '#ffedd5', RRHH: '#d1fae5', Visualizador: '#ede9fe' }

// Backend role format -> etiqueta legible
const roleLabelMap = { empresa_admin: 'Administrador', empresa_rrhh: 'RRHH', empresa_viewer: 'Visualizador' }
const roleLabel = (r) => roleLabelMap[r] || r || 'Visualizador'

function UsuariosInternos() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loadError, setLoadError] = useState('')
  const [showInvite, setShowInvite] = useState(false)
  const [search, setSearch] = useState('')
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', role: 'empresa_viewer' })
  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState({ id: null, name: '', role: 'empresa_viewer' })

  const loadUsers = () => {
    if (!user?.companyId) return
    api.get(`/companies/${user.companyId}/users`).then(r => setUsers(r.data)).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  useEffect(() => {
    loadUsers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.companyId])

  const isActive = (u) => u.status === 'activo' || u.status === true

  const filtered = users.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()) || roleLabel(u.role).toLowerCase().includes(search.toLowerCase())
  )

  const activeUsers = users.filter(isActive).length

  const handleInvite = () => {
    if (!user?.companyId) return
    api.post(`/companies/${user.companyId}/users/invite`, inviteForm)
      .then(() => {
        setShowInvite(false)
        setInviteForm({ name: '', email: '', role: 'empresa_viewer' })
        loadUsers()
      })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const openEdit = (u) => {
    setEditForm({ id: u.id, name: u.name, role: u.role })
    setShowEdit(true)
  }

  const handleEdit = () => {
    if (!user?.companyId || !editForm.id) return
    api.put(`/companies/${user.companyId}/users/${editForm.id}`, { name: editForm.name, role: editForm.role })
      .then(() => {
        setShowEdit(false)
        loadUsers()
      })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const toggleStatus = (userId, currentlyActive) => {
    if (!user?.companyId) return
    const newStatus = currentlyActive ? 'suspendido' : 'activo'
    api.patch(`/companies/${user.companyId}/users/${userId}/status`, { status: newStatus })
      .then(() => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: newStatus } : u))
      }).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Usuarios Internos</h1>
          <p className="dash-page-sub">Gestiona quién tiene acceso al panel de control de la empresa</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowInvite(true)}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>person_add</span>
            Invitar usuario
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#2563eb' }}>group</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{users.length}</span>
            <span className="kpi-label">Total usuarios</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>check_circle</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{activeUsers}</span>
            <span className="kpi-label">Usuarios activos</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>admin_panel_settings</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{users.filter(u => u.role === 'empresa_admin').length}</span>
            <span className="kpi-label">Administradores</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#7c3aed' }}>visibility</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{users.filter(u => u.role === 'empresa_viewer' || u.role === 'empresa_rrhh').length}</span>
            <span className="kpi-label">Otros roles</span>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Usuarios del sistema</h2>
          <div className="dash-header-right">
            <span className="dash-card-badge">{filtered.length} registros</span>
          </div>
        </div>

        <div className="dash-toolbar">
          <div className="dash-toolbar-left" />
          <div className="dash-search">
            <span className="material-symbols-outlined dash-search-icon">search</span>
            <input type="text" placeholder="Buscar por nombre, email o rol..." value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button className="dash-search-clear" onClick={() => setSearch('')}><span className="material-symbols-outlined">close</span></button>}
          </div>
        </div>

        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Último acceso</th>
                <th style={{ width: 160 }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => {
                const label = roleLabel(u.role)
                const active = isActive(u)
                const initials = (u.name || '').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
                return (
                <tr key={u.id}>
                  <td>
                    <div className="emp-cell">
                      <div className="emp-avatar" style={{ background: roleColors[label], width: 34, height: 34, fontSize: '.7rem' }}>{u.avatar || initials}</div>
                      <span className="emp-name">{u.name}</span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className="role-badge" style={{ background: roleBg[label], color: roleColors[label], display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>{rolesInfo.find(r => r.role === label)?.icon}</span>
                      {label}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${active ? 'success' : 'error'}`}>
                      <span className="material-symbols-outlined status-icon">{active ? 'check_circle' : 'cancel'}</span>
                      {active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td><span className="td-hora">{u.lastAccess}</span></td>
                  <td>
                    <div className="table-actions">
                      <button className="btn btn-sm btn-outline" onClick={() => openEdit(u)}>Editar</button>
                      <button className="btn btn-sm btn-outline" style={{ color: '#ef4444', borderColor: '#fca5a5' }} onClick={() => toggleStatus(u.id, active)}>
                        {active ? 'Suspender' : 'Activar'}
                      </button>
                    </div>
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Roles y permisos</h2>
          <span className="dash-card-badge">Control de acceso</span>
        </div>
        <div className="roles-grid">
          {rolesInfo.map(r => (
            <div key={r.role} className="role-card-mini" style={{ borderTop: `3px solid ${r.color}` }}>
              <span className="role-card-icon" style={{ background: r.bg }}>
                <span className="material-symbols-outlined" style={{ color: r.color }}>{r.icon}</span>
              </span>
              <strong>{r.role}</strong>
              <p>{r.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {showInvite && (
        <div className="modal-overlay" onClick={() => setShowInvite(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Invitar nuevo usuario</h3>
              <button className="modal-close" onClick={() => setShowInvite(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="modal-body">
              <div className="auth-field">
                <label>Nombre completo</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">person</span>
                  <input type="text" placeholder="Nombre del usuario" value={inviteForm.name} onChange={e => setInviteForm(f => ({ ...f, name: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Correo electrónico</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">mail</span>
                  <input type="email" placeholder="usuario@miempresa.com" value={inviteForm.email} onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Rol de acceso</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">badge</span>
                  <select value={inviteForm.role} onChange={e => setInviteForm(f => ({ ...f, role: e.target.value }))}>
                    <option value="empresa_admin">Administrador</option>
                    <option value="empresa_rrhh">RRHH</option>
                    <option value="empresa_viewer">Visualizador</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={handleInvite}>Enviar invitación</button>
              <button className="btn btn-outline" onClick={() => setShowInvite(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Editar usuario</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="modal-body">
              <div className="auth-field">
                <label>Nombre completo</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">person</span>
                  <input type="text" placeholder="Nombre del usuario" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Rol de acceso</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">badge</span>
                  <select value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}>
                    <option value="empresa_admin">Administrador</option>
                    <option value="empresa_rrhh">RRHH</option>
                    <option value="empresa_viewer">Visualizador</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={handleEdit}>Guardar cambios</button>
              <button className="btn btn-outline" onClick={() => setShowEdit(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default UsuariosInternos
