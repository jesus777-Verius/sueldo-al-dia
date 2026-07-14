import { useState, useEffect, useMemo } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const avatarColors = ['#f97316', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899', '#f59e0b', '#14b8a6', '#ef4444', '#3b82f6']

const deptColors = ['#2563eb', '#7c3aed', '#059669', '#d97706', '#dc2626', '#0891b2', '#db2777', '#65a30d']
const deptIcons = ['trending_up', 'precision_manufacturing', 'terminal', 'diversity_3', 'shopping_cart', 'engineering', 'finance', 'school']

const emptyForm = { name: '', limitPct: 40, budget: '', manager: '', color: deptColors[0], icon: deptIcons[0] }

function Departamentos() {
  const { user } = useAuth()
  const userRole = user?.role
  const isViewer = userRole === 'empresa_viewer'
  const canEdit = userRole === 'empresa_admin' || userRole === 'empresa_rrhh'
  
  const [depts, setDepts] = useState([])
  const [loadError, setLoadError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [selectedDept, setSelectedDept] = useState(null)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const loadDepts = () => {
    if (!user?.companyId) return Promise.resolve()
    return api.get(`/companies/${user.companyId}/departments`)
      .then(res => {
        const raw = Array.isArray(res.data) ? res.data : (res.data?.data ?? [])
        const mapped = raw.map((d, i) => ({
          ...d,
          count: d.employeeCount ?? d.count ?? 0,
          totalAdvances: d.totalAdvances ?? 0,
          thisMonth: d.thisMonth ?? 0,
          headcount: d.headcount ?? d.employeeCount ?? 0,
          limit: d.limitPct ?? d.limit ?? 0,
          budget: d.budget ?? 0,
          manager: d.manager ?? '',
          color: d.color ?? deptColors[i % deptColors.length],
          icon: d.icon ?? deptIcons[i % deptIcons.length],
          employees: Array.isArray(d.employees)
            ? d.employees.map(e => (typeof e === 'string' ? e : (e.name ?? e.fullName ?? '')))
            : [],
        }))
        setDepts(mapped)
      })
      .catch(() => setDepts([]))
  }

  useEffect(() => {
    loadDepts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.companyId])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm)
    setSelectedDept(null)
    setShowModal(true)
  }

  const openEdit = (d) => {
    setEditingId(d.id)
    setForm({
      name: d.name ?? '',
      limitPct: d.limit ?? 40,
      budget: d.budget ?? '',
      manager: d.manager ?? '',
      color: d.color ?? deptColors[0],
      icon: d.icon ?? deptIcons[0],
    })
    setShowModal(true)
  }

  const handleSave = () => {
    if (!user?.companyId || !form.name.trim()) return
    setSaving(true)
    const body = {
      name: form.name,
      limitPct: Number(form.limitPct) || 0,
      budget: Number(form.budget) || 0,
      manager: form.manager,
      color: form.color,
      icon: form.icon,
    }
    const req = editingId
      ? api.put(`/companies/${user.companyId}/departments/${editingId}`, body)
      : api.post(`/companies/${user.companyId}/departments`, body)
    req
      .then(() => loadDepts())
      .then(() => {
        setShowModal(false)
        setEditingId(null)
        setForm(emptyForm)
        setSelectedDept(null)
      })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
      .finally(() => setSaving(false))
  }

  const handleDelete = (d) => {
    if (!user?.companyId) return
    if (!window.confirm(`¿Eliminar el departamento "${d.name}"?`)) return
    api.delete(`/companies/${user.companyId}/departments/${d.id}`)
      .then(() => {
        setDepts(prev => prev.filter(x => x.id !== d.id))
        setSelectedDept(null)
      })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const totalEmps = depts.reduce((s, d) => s + d.count, 0)
  const totalAdvances = depts.reduce((s, d) => s + d.totalAdvances, 0)
  const avgLimit = depts.length ? Math.round(depts.reduce((s, d) => s + d.limit, 0) / depts.length) : 0

  const filtered = useMemo(() => {
    if (!search.trim()) return depts
    const q = search.toLowerCase()
    return depts.filter(d => d.name.toLowerCase().includes(q))
  }, [depts, search])

  const sorted = [...filtered].sort((a, b) => b.count - a.count)

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Departamentos</h1>
          <p className="dash-page-sub">Organiza a tus empleados por áreas y configura límites por departamento</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            Nuevo departamento
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#2563eb' }}>business</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{depts.length}</span>
            <span className="kpi-label">Departamentos</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>group</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{totalEmps}</span>
            <span className="kpi-label">Empleados agrupados</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#7c3aed' }}>percent</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{avgLimit}%</span>
            <span className="kpi-label">Límite promedio</span>
            <span className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              +3% vs mes anterior
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>payments</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">${totalAdvances.toLocaleString()}</span>
            <span className="kpi-label">Total adelantos</span>
            <span className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              +12% vs mes anterior
            </span>
          </div>
        </div>
      </div>

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <span className="toolbar-result-count">{filtered.length} departamentos</span>
        </div>
        <div className="dash-search">
          <span className="material-symbols-outlined dash-search-icon">search</span>
          <input type="text" placeholder="Buscar departamento..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && (
            <button className="dash-search-clear" onClick={() => setSearch('')}>
              <span className="material-symbols-outlined">close</span>
            </button>
          )}
        </div>
      </div>

      <div className="dept-enhanced-grid">
        {sorted.map(d => {
          const pctUsed = Math.round((d.thisMonth / d.budget) * 100)
          const initials = d.employees.slice(0, 3).map(n => n.split(' ').map(w => w[0]).join(''))
          return (
            <div
              key={d.id}
              className="dept-enhanced-card"
              onClick={() => setSelectedDept(d)}
            >
              <div className="dept-ecard-top">
                <div className="dept-ecard-icon" style={{ background: `linear-gradient(135deg, ${d.color}20, ${d.color}40)` }}>
                  <span className="material-symbols-outlined" style={{ color: d.color, fontSize: 24 }}>{d.icon}</span>
                </div>
                <div className="dept-ecard-info">
                  <h3>{d.name}</h3>
                  <span className="dept-ecard-sub">{d.employees.length} empleados</span>
                </div>
                <span className="dept-ecard-badge">{d.limit}%</span>
              </div>

              <div className="dept-ecard-stats">
                <div className="dept-ecard-stat">
                  <span className="dept-ecard-stat-value">${d.thisMonth.toLocaleString()}</span>
                  <span className="dept-ecard-stat-label">Este mes</span>
                </div>
                <div className="dept-ecard-stat">
                  <span className="dept-ecard-stat-value">${d.totalAdvances.toLocaleString()}</span>
                  <span className="dept-ecard-stat-label">Total</span>
                </div>
                <div className="dept-ecard-stat">
                  <span className="dept-ecard-stat-value">{d.count}</span>
                  <span className="dept-ecard-stat-label">Empleados</span>
                </div>
              </div>

              <div className="dept-ecard-bar-section">
                <div className="dept-ecard-bar-header">
                  <span>Presupuesto usado</span>
                  <span className="dept-ecard-bar-pct">{pctUsed}%</span>
                </div>
                <div className="dept-ecard-bar">
                  <div className="dept-ecard-bar-fill" style={{ width: `${pctUsed}%`, background: d.color }} />
                </div>
              </div>

              <div className="dept-ecard-footer">
                <div className="dept-avatar-stack">
                  {initials.map((init, i) => (
                    <div key={i} className="dept-avatar-mini" style={{ background: avatarColors[(d.id + i) % avatarColors.length], zIndex: 3 - i }}>
                      {init}
                    </div>
                  ))}
                  {d.employees.length > 3 && (
                    <div className="dept-avatar-more">+{d.employees.length - 3}</div>
                  )}
                </div>
                <div className="dept-ecard-actions">
                  <button className="btn btn-sm btn-outline" onClick={e => { e.stopPropagation(); openEdit(d) }}>
                    Editar
                  </button>
                  <button className="btn btn-sm btn-outline" style={{ color: '#ef4444', borderColor: '#fca5a5' }} onClick={e => { e.stopPropagation(); handleDelete(d) }}>
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? 'Editar departamento' : 'Nuevo departamento'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="auth-field">
                <label>Nombre del departamento</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">business</span>
                  <input type="text" placeholder="Ej: Marketing" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Límite de retiro global (%)</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">percent</span>
                  <input type="number" placeholder="40" min={10} max={80} value={form.limitPct} onChange={e => setForm(f => ({ ...f, limitPct: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Presupuesto mensual ($)</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">account_balance</span>
                  <input type="number" placeholder="0.00" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Encargado del departamento</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">person</span>
                  <input type="text" placeholder="Nombre del responsable" value={form.manager} onChange={e => setForm(f => ({ ...f, manager: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Color</label>
                <div className="dept-color-picker" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {deptColors.map(c => (
                    <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                      style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: form.color === c ? '3px solid #1e293b' : '2px solid #fff', cursor: 'pointer' }} />
                  ))}
                </div>
              </div>
              <div className="auth-field">
                <label>Ícono</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">{form.icon}</span>
                  <select value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}>
                    {deptIcons.map(ic => <option key={ic} value={ic}>{ic}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{editingId ? 'Guardar cambios' : 'Crear departamento'}</button>
              <button className="btn btn-outline" onClick={() => { setShowModal(false); setEditingId(null); setForm(emptyForm) }}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {selectedDept && !showModal && (
        <div className="modal-overlay" onClick={() => setSelectedDept(null)}>
          <div className="modal-card modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-user">
                <div className="dept-ecard-icon" style={{ background: `linear-gradient(135deg, ${selectedDept.color}20, ${selectedDept.color}40)`, width: 40, height: 40 }}>
                  <span className="material-symbols-outlined" style={{ color: selectedDept.color, fontSize: 22 }}>{selectedDept.icon}</span>
                </div>
                <div>
                  <h3>{selectedDept.name}</h3>
                  <span className="modal-header-sub">{selectedDept.employees.length} empleados • Límite {selectedDept.limit}%</span>
                </div>
              </div>
              <button className="modal-close" onClick={() => setSelectedDept(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="profile-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="profile-stat-card">
                  <span className="pstat-icon" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#059669', fontSize: 20 }}>group</span>
                  </span>
                  <div>
                    <span className="pstat-label">Empleados</span>
                    <span className="pstat-value">{selectedDept.count}</span>
                  </div>
                </div>
                <div className="profile-stat-card">
                  <span className="pstat-icon" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#ea580c', fontSize: 20 }}>payments</span>
                  </span>
                  <div>
                    <span className="pstat-label">Total adelantos</span>
                    <span className="pstat-value">${selectedDept.totalAdvances.toLocaleString()}</span>
                  </div>
                </div>
                <div className="profile-stat-card">
                  <span className="pstat-icon" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#7c3aed', fontSize: 20 }}>calendar_month</span>
                  </span>
                  <div>
                    <span className="pstat-label">Este mes</span>
                    <span className="pstat-value">${selectedDept.thisMonth.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="profile-section">
                <h4>
                  <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#64748b' }}>group</span>
                  Empleados ({selectedDept.employees.length})
                </h4>
                <div className="dept-employee-list">
                  {selectedDept.employees.map((name, i) => {
                    const initials = name.split(' ').map(w => w[0]).join('')
                    return (
                      <div key={i} className="dept-employee-row">
                        <div className="emp-avatar" style={{ background: avatarColors[i % avatarColors.length], width: 30, height: 30, fontSize: '.65rem' }}>
                          {initials}
                        </div>
                        <span className="emp-name" style={{ fontSize: '.85rem' }}>{name}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => openEdit(selectedDept)}>Editar departamento</button>
              <button className="btn btn-outline" style={{ color: '#ef4444', borderColor: '#fca5a5' }} onClick={() => handleDelete(selectedDept)}>Eliminar</button>
              <button className="btn btn-outline" onClick={() => setSelectedDept(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Departamentos
