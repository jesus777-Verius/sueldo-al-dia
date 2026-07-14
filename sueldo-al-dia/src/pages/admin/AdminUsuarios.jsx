import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const ROLES_ES = {
  super_admin: 'Super Admin',
  operador: 'Operador',
  empresa_admin: 'Admin Empresa',
  empresa_rrhh: 'RRHH Empresa',
  empresa_viewer: 'Viewer Empresa',
  empleado: 'Empleado'
}

const KYC_STATUS_ES = {
  pending: 'Pendiente',
  in_review: 'En revisión',
  approved: 'Aprobado',
  rejected: 'Rechazado'
}

const STATUS_ES = {
  activo: 'Activo',
  inactivo: 'Inactivo',
  suspendido: 'Suspendido'
}

function AdminUsuarios() {
  const [users, setUsers] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [kycFilter, setKycFilter] = useState('')
  const [issuesOnly, setIssuesOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [editUser, setEditUser] = useState(null)
  const [editLoading, setEditLoading] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })
  const [kycStats, setKycStats] = useState(null)
  const [detailUser, setDetailUser] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailData, setDetailData] = useState(null)
  const [resetLoading, setResetLoading] = useState(null)

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await api.get('/admin/users')
      setUsers(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudieron cargar los usuarios')
    } finally { setLoading(false) }
  }

  const fetchKYCStats = async () => {
    try { const res = await api.get('/admin/kyc-stats'); setKycStats(res.data) } catch {}
  }

  useEffect(() => { fetchUsers(); fetchKYCStats() }, [])

  useEffect(() => {
    let result = [...users]
    if (roleFilter) result = result.filter(u => u.role === roleFilter)
    if (statusFilter) result = result.filter(u => u.status === statusFilter)
    if (kycFilter) result = result.filter(u => u.kycStatus === kycFilter)
    if (issuesOnly) result = result.filter(u => u.hasIssues)
    if (search) {
      const s = search.toLowerCase()
      result = result.filter(u => u.name?.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s) || u.ci?.toLowerCase().includes(s))
    }
    setFilteredUsers(result)
  }, [users, roleFilter, statusFilter, kycFilter, issuesOnly, search])

  const handleUpdateUser = async (e) => {
    e.preventDefault()
    if (!editUser) return
    try {
      setEditLoading(true)
      const updates = { role: editUser.role, status: editUser.status, kycStatus: editUser.kycStatus }
      await api.patch(`/admin/users/${editUser.id}`, updates)
      setUsers(prev => prev.map(u => u.id === editUser.id ? { ...u, ...updates } : u))
      setEditUser(null)
      setToast({ show: true, message: 'Usuario actualizado', type: 'success' })
    } catch (err) { setError(err.response?.data?.error || 'Error') }
    finally { setEditLoading(false) }
  }

  const handleResetPassword = async (userId, userName) => {
    if (!confirm(`¿Resetear password de ${userName}? Se generará una contraseña temporal.`)) return
    try {
      setResetLoading(userId)
      const res = await api.post(`/admin/users/${userId}/reset-password`)
      setToast({ show: true, message: `Password reseteado. Temp: ${res.data.tempPassword}`, type: 'success' })
    } catch (err) { setToast({ show: true, message: err.response?.data?.error || 'Error', type: 'error' }) }
    finally { setResetLoading(null) }
  }

  const handleViewDetail = async (userId) => {
    try {
      setDetailLoading(true)
      setDetailUser(userId)
      const res = await api.get(`/admin/users/${userId}/detail`)
      setDetailData(res.data)
    } catch (err) { setToast({ show: true, message: 'Error cargando detalle', type: 'error' }) }
    finally { setDetailLoading(false) }
  }

  const handleSuspend = async (userId) => {
    if (!confirm('¿Suspender este usuario?')) return
    try {
      await api.post(`/admin/users/${userId}/suspend`)
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'suspendido' } : u))
      setToast({ show: true, message: 'Usuario suspendido', type: 'success' })
    } catch (err) { setToast({ show: true, message: 'Error', type: 'error' }) }
  }

  const handleActivate = async (userId) => {
    try {
      await api.post(`/admin/users/${userId}/activate`)
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'activo' } : u))
      setToast({ show: true, message: 'Usuario activado', type: 'success' })
    } catch (err) { setToast({ show: true, message: 'Error', type: 'error' }) }
  }

  const handleDisable2FA = async (userId) => {
    if (!confirm('¿Deshabilitar 2FA de este usuario?')) return
    try {
      await api.post(`/admin/users/${userId}/disable-2fa`)
      setToast({ show: true, message: '2FA deshabilitado', type: 'success' })
    } catch (err) { setToast({ show: true, message: 'Error', type: 'error' }) }
  }

  const clearFilters = () => { setRoleFilter(''); setStatusFilter(''); setKycFilter(''); setIssuesOnly(false); setSearch('') }
  const activeFiltersCount = [roleFilter, statusFilter, kycFilter, issuesOnly, search].filter(Boolean).length

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}><div style={{ textAlign: 'center', color: '#78716c' }}><div className="spinner" style={{ margin: '0 auto 1rem' }}></div>Cargando usuarios...</div></div>

  return (
    <div>
      <div className="dash-page-header">
        <h1>Gestión de Usuarios y Roles</h1>
        <p className="dash-page-sub">Administra todos los usuarios de la plataforma</p>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{error}</div>}

      {kycStats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 16 }}>
          <StatCard icon="pending_actions" label="KYC Pendientes" value={kycStats.total.pending} color="#f59e0b" />
          <StatCard icon="rate_review" label="En Revisión" value={kycStats.total.in_review} color="#3b82f6" />
          <StatCard icon="verified" label="Aprobados" value={kycStats.total.approved} color="#10b981" />
          <StatCard icon="cancel" label="Rechazados" value={kycStats.total.rejected} color="#ef4444" />
          <StatCard icon="warning" label="Con Problemas" value={users.filter(u => u.hasIssues).length} color="#f97316" />
        </div>
      )}

      <div className="dash-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <input type="text" placeholder="Buscar por nombre, email, CI..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: '1 1 200px', minWidth: 200, padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid #e7e5e4', fontSize: '0.875rem' }} />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid #e7e5e4', fontSize: '0.875rem' }}>
            <option value="">Todos los roles</option>
            {Object.entries(ROLES_ES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid #e7e5e4', fontSize: '0.875rem' }}>
            <option value="">Todos los estados</option>
            {Object.entries(STATUS_ES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select value={kycFilter} onChange={(e) => setKycFilter(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid #e7e5e4', fontSize: '0.875rem' }}>
            <option value="">KYC: Todos</option>
            {Object.entries(KYC_STATUS_ES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.875rem' }}>
            <input type="checkbox" checked={issuesOnly} onChange={(e) => setIssuesOnly(e.target.checked)} />Solo con problemas
          </label>
          {activeFiltersCount > 0 && <button onClick={clearFilters} className="btn btn-sm btn-outline" style={{ marginLeft: 'auto' }}>Limpiar ({activeFiltersCount})</button>}
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead><tr><th>Usuario</th><th>Email</th><th>Rol</th><th>Empresa</th><th>Estado</th><th>KYC</th><th>Tickets</th><th>Acciones</th></tr></thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: 40, color: '#a8a29e' }}>No hay usuarios</td></tr>
              ) : filteredUsers.map(user => (
                <tr key={user.id} style={user.hasIssues ? { background: '#fef2f2' } : {}}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="dash-avatar" style={{ width: 32, height: 32, fontSize: '0.875rem', background: user.hasIssues ? '#ef4444' : '#f97316' }}>{user.name?.charAt(0)?.toUpperCase() || 'U'}</div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{user.name}</div>
                        {user.ci && <div style={{ fontSize: '0.75rem', color: '#78716c' }}>CI: {user.ci}</div>}
                      </div>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td><span className="status-badge" style={{ background: '#ede9fe', color: '#7c3aed' }}>{ROLES_ES[user.role] || user.role}</span></td>
                  <td>{user.Company?.businessName || '—'}</td>
                  <td><span className={`status-badge ${user.status === 'activo' ? 'success' : user.status === 'suspendido' ? 'error' : 'warning'}`}>{STATUS_ES[user.status] || user.status}</span></td>
                  <td><span className={`status-badge ${user.kycStatus === 'approved' ? 'success' : user.kycStatus === 'rejected' ? 'error' : user.kycStatus === 'in_review' ? 'warning' : ''}`}>{KYC_STATUS_ES[user.kycStatus] || user.kycStatus}</span></td>
                  <td>{user.openTickets > 0 ? <span style={{ color: '#ef4444', fontWeight: 600 }}>{user.openTickets}</span> : <span style={{ color: '#78716c' }}>—</span>}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <button className="btn btn-sm btn-outline" onClick={() => setEditUser(user)} style={{ fontSize: '0.75rem' }}>Editar</button>
                      <button className="btn btn-sm btn-outline" onClick={() => handleViewDetail(user.id)} style={{ fontSize: '0.75rem', borderColor: '#3b82f6', color: '#3b82f6' }}>Detalle</button>
                      <button className="btn btn-sm btn-outline" disabled={resetLoading === user.id} onClick={() => handleResetPassword(user.id, user.name)} style={{ fontSize: '0.75rem', borderColor: '#f59e0b', color: '#f59e0b' }}>{resetLoading === user.id ? '...' : 'Reset Pass'}</button>
                      {user.status === 'activo' ? (
                        <button className="btn btn-sm btn-outline" onClick={() => handleSuspend(user.id)} style={{ fontSize: '0.75rem', borderColor: '#ef4444', color: '#ef4444' }}>Suspender</button>
                      ) : user.status === 'suspendido' ? (
                        <button className="btn btn-sm btn-outline" onClick={() => handleActivate(user.id)} style={{ fontSize: '0.75rem', borderColor: '#10b981', color: '#10b981' }}>Activar</button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ padding: '1rem', borderTop: '1px solid #e7e5e4', fontSize: '0.875rem', color: '#78716c' }}>
          Mostrando {filteredUsers.length} de {users.length} usuarios
        </div>
      </div>

      {/* Edit Modal */}
      {editUser && (
        <div className="modal-overlay" onClick={() => !editLoading && setEditUser(null)}>
          <div className="modal-card" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Editar Usuario</h3><button className="modal-close" onClick={() => !editLoading && setEditUser(null)}><span className="material-symbols-outlined">close</span></button></div>
            <form onSubmit={handleUpdateUser}>
              <div className="modal-body">
                <div className="auth-field"><label>Nombre</label><div className="input-wrap"><input type="text" value={editUser.name || ''} disabled /></div></div>
                <div className="auth-field"><label>Email</label><div className="input-wrap"><input type="text" value={editUser.email || ''} disabled /></div></div>
                {editUser.Company && <div className="auth-field"><label>Empresa</label><div className="input-wrap"><input type="text" value={editUser.Company.businessName || ''} disabled /></div></div>}
                <div className="auth-field"><label>Rol</label><div className="input-wrap"><select value={editUser.role} onChange={(e) => setEditUser(prev => ({ ...prev, role: e.target.value }))}>{Object.entries(ROLES_ES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></div>
                <div className="auth-field"><label>Estado</label><div className="input-wrap"><select value={editUser.status} onChange={(e) => setEditUser(prev => ({ ...prev, status: e.target.value }))}>{Object.entries(STATUS_ES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></div>
                <div className="auth-field"><label>KYC</label><div className="input-wrap"><select value={editUser.kycStatus} onChange={(e) => setEditUser(prev => ({ ...prev, kycStatus: e.target.value }))}>{Object.entries(KYC_STATUS_ES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setEditUser(null)} disabled={editLoading}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={editLoading}>{editLoading ? 'Guardando...' : 'Guardar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailUser && (
        <div className="modal-overlay" onClick={() => { setDetailUser(null); setDetailData(null) }}>
          <div className="modal-card" style={{ maxWidth: 700, maxHeight: '85vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Detalle de Usuario</h3><button className="modal-close" onClick={() => { setDetailUser(null); setDetailData(null) }}><span className="material-symbols-outlined">close</span></button></div>
            <div className="modal-body">
              {detailLoading ? <div style={{ textAlign: 'center', padding: 30 }}><div className="spinner" style={{ margin: '0 auto' }}></div></div> : detailData && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                    <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 8 }}><div style={{ fontSize: '0.75rem', color: '#78716c' }}>Nombre</div><div style={{ fontWeight: 600 }}>{detailData.user?.name}</div></div>
                    <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 8 }}><div style={{ fontSize: '0.75rem', color: '#78716c' }}>Email</div><div style={{ fontWeight: 600 }}>{detailData.user?.email}</div></div>
                    <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 8 }}><div style={{ fontSize: '0.75rem', color: '#78716c' }}>Rol</div><div style={{ fontWeight: 600 }}>{ROLES_ES[detailData.user?.role]}</div></div>
                    <div style={{ padding: '0.75rem', background: '#f9fafb', borderRadius: 8 }}><div style={{ fontSize: '0.75rem', color: '#78716c' }}>2FA</div><div style={{ fontWeight: 600 }}>{detailData.user?.twoFactorEnabled ? 'Habilitado' : 'Deshabilitado'}</div></div>
                  </div>

                  {detailData.loginHistory?.length > 0 && (
                    <div style={{ marginBottom: 16 }}><h4 style={{ fontSize: '0.9rem', marginBottom: 8 }}>Historial de Login</h4>
                      {detailData.loginHistory.slice(0, 5).map(l => <div key={l.id} style={{ padding: '0.5rem', borderBottom: '1px solid #e7e5e4', fontSize: '0.85rem' }}>{l.action} — {l.ip || 'N/A'} — {new Date(l.createdAt).toLocaleString()}</div>)}
                    </div>
                  )}

                  {detailData.transactions?.length > 0 && (
                    <div style={{ marginBottom: 16 }}><h4 style={{ fontSize: '0.9rem', marginBottom: 8 }}>Últimas Transacciones</h4>
                      <table className="dash-table" style={{ fontSize: '0.85rem' }}><thead><tr><th>Fecha</th><th>Monto</th><th>Estado</th></tr></thead>
                        <tbody>{detailData.transactions.slice(0, 5).map(t => <tr key={t.id}><td>{t.date}</td><td>${Number(t.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td><td><span className={`status-badge ${t.status === 'paid' || t.status === 'completed' ? 'success' : t.status === 'rejected' ? 'error' : 'warning'}`}>{t.status}</span></td></tr>)}</tbody>
                      </table>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => handleDisable2FA(detailUser)} style={{ borderColor: '#f59e0b', color: '#f59e0b' }}>Deshabilitar 2FA</button>
                    <button className="btn btn-outline btn-sm" onClick={() => { handleResetPassword(detailUser, detailData.user?.name); setDetailUser(null); setDetailData(null) }} style={{ borderColor: '#f59e0b', color: '#f59e0b' }}>Reset Password</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {toast.show && <Toast message={toast.message} type={toast.type} onClose={() => setToast({ show: false, message: '', type: 'success' })} />}
    </div>
  )
}

function StatCard({ icon, label, value, color }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 14, padding: '0.9rem 1.1rem', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span className="material-symbols-outlined" style={{ color }}>{icon}</span></div>
      <div><div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#431407' }}>{value}</div><div style={{ fontSize: '0.76rem', color: '#78716c' }}>{label}</div></div>
    </div>
  )
}

export default AdminUsuarios
