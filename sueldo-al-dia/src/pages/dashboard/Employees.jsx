import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

function formatSalary(value) {
  const num = parseFloat(value)
  return isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`
}

const avatarColors = ['#f97316', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899', '#f59e0b', '#14b8a6', '#ef4444']

function Employees() {
  const { user } = useAuth()
  const companyId = user?.companyId
  const userRole = user?.role

  // Permisos por rol
  const canEdit = userRole === 'empresa_admin' || userRole === 'empresa_rrhh'
  const canCreate = userRole === 'empresa_admin' || userRole === 'empresa_rrhh'
  const canDelete = userRole === 'empresa_admin'
  const isReadOnly = userRole === 'empresa_viewer'

  const [limitPct, setLimitPct] = useState(40)
  const [csvData, setCsvData] = useState(null)
  const [fileName, setFileName] = useState('')
  const [uploadResult, setUploadResult] = useState(null)
  const [search, setSearch] = useState('')
  const [deptFilter, setDeptFilter] = useState('Todos')
  const [departments, setDepartments] = useState(['Todos'])
  const [statusFilter, setStatusFilter] = useState('todos')
  const [page, setPage] = useState(1)
  const [selectedEmp, setSelectedEmp] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', ci: '', deptId: '', salary: '', phone: '', email: '' })
  const [addError, setAddError] = useState('')
  const [employees, setEmployees] = useState([])
  const [calcSalary, setCalcSalary] = useState(1200)
  const [calcDays, setCalcDays] = useState(12)
  const [empHistory, setEmpHistory] = useState([])
  const [empHistoryLoading, setEmpHistoryLoading] = useState(false)
  const [monthWithdrawals, setMonthWithdrawals] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [editError, setEditError] = useState('')
  const [listError, setListError] = useState('')
  const perPage = 6

  useEffect(() => {
    if (!companyId) return
    api.get(`/companies/${companyId}/employees`)
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : (res.data.data || res.data.employees || [])
        setEmployees(data)
      })
      .catch(err => {
        setListError(err.response?.data?.error || 'No se pudieron cargar los empleados')
        setEmployees([])
      })

    // Retiros del mes (transacciones pagadas/conciliadas del mes actual)
    api.get(`/companies/${companyId}/transactions`)
      .then(res => {
        const txs = Array.isArray(res.data) ? res.data : []
        const month = new Date().toISOString().slice(0, 7)
        const total = txs
          .filter(t => ['paid', 'completed'].includes((t.status || '').toLowerCase()) && (t.date || '').startsWith(month))
          .reduce((s, t) => s + Number(t.amountSent || 0), 0)
        setMonthWithdrawals(total)
      })
      .catch(() => setMonthWithdrawals(null))
  }, [companyId])

  // Historial real del empleado seleccionado
  useEffect(() => {
    if (!selectedEmp || !companyId) { setEmpHistory([]); return }
    setEmpHistoryLoading(true)
    api.get(`/companies/${companyId}/employees/${selectedEmp.id}/history`)
      .then(res => setEmpHistory(Array.isArray(res.data) ? res.data : []))
      .catch(() => setEmpHistory([]))
      .finally(() => setEmpHistoryLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEmp?.id, companyId])

  useEffect(() => {
    if (!companyId) return
    api.get(`/companies/${companyId}/departments`)
      .then(res => {
        const data = Array.isArray(res.data) ? res.data : (res.data.data || [])
        setDepartments(['Todos', ...data])
      })
      .catch(err => {
        console.error('Error cargando departamentos:', err)
        setDepartments(['Todos'])
      })
  }, [companyId])

  const getDeptName = (d) => typeof d === 'object' ? d.name : d

  const filtered = employees.filter(e => {
    const matchSearch = !search || e.name.toLowerCase().includes(search.toLowerCase()) || (e.ci || '').includes(search) || (e.dept || '').toLowerCase().includes(search.toLowerCase())
    const matchDept = deptFilter === 'Todos' || e.dept === getDeptName(deptFilter)
    const matchStatus = statusFilter === 'todos' || (statusFilter === 'activos' && e.active) || (statusFilter === 'inactivos' && !e.active)
    return matchSearch && matchDept && matchStatus
  })

  const totalPages = Math.ceil(filtered.length / perPage)
  const currentPage = filtered.slice((page - 1) * perPage, page * perPage)

  const activeCount = employees.filter(e => e.active).length
  const inactiveCount = employees.filter(e => !e.active).length

  const calcAvailable = (salary, days, pct) => {
    const quincenal = salary / 2
    const devengado = (quincenal / 15) * days
    const maxRetiro = devengado * (pct / 100)
    return { quincenal, devengado, maxRetiro }
  }

  const handleFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setFileName(file.name)
    setUploadResult(null)
    const reader = new FileReader()
    reader.onload = (ev) => setCsvData(ev.target.result)
    reader.readAsText(file)
  }

  // Convierte el contenido CSV o JSON en un array de empleados
  const parseNomina = (raw, name) => {
    const text = (raw || '').trim()
    if (!text) return []
    // JSON
    if (name.toLowerCase().endsWith('.json') || text.startsWith('[') || text.startsWith('{')) {
      const arr = JSON.parse(text)
      const list = Array.isArray(arr) ? arr : [arr]
      return list.map(o => ({
        name: o.nombre || o.name || '',
        ci: o.cedula || o.ci || '',
        salary: parseFloat(o.sueldo_mensual || o.salary || o.sueldo || 0),
        daysWorked: parseInt(o.dias_trabajados || o.daysWorked || o.dias || 0, 10),
        email: o.email || o.correo || '',
        phone: o.telefono || o.phone || '',
        limitPct,
        active: true,
      }))
    }
    // CSV
    const lines = text.split(/\r?\n/).filter(l => l.trim())
    if (lines.length < 2) return []
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
    const idx = (names) => headers.findIndex(h => names.includes(h))
    const iName = idx(['nombre', 'name'])
    const iCi = idx(['cedula', 'cédula', 'ci'])
    const iSalary = idx(['sueldo_mensual', 'sueldo', 'salary', 'salario'])
    const iDays = idx(['dias_trabajados', 'dias', 'días', 'daysworked'])
    const iEmail = idx(['email', 'correo'])
    const iPhone = idx(['telefono', 'teléfono', 'phone'])
    return lines.slice(1).map(line => {
      const cols = line.split(',').map(c => c.trim())
      return {
        name: iName >= 0 ? cols[iName] : '',
        ci: iCi >= 0 ? cols[iCi] : '',
        salary: iSalary >= 0 ? parseFloat(cols[iSalary] || 0) : 0,
        daysWorked: iDays >= 0 ? parseInt(cols[iDays] || 0, 10) : 0,
        email: iEmail >= 0 ? cols[iEmail] : '',
        phone: iPhone >= 0 ? cols[iPhone] : '',
        limitPct,
        active: true,
      }
    }).filter(e => e.name && e.salary > 0)
  }

  const handleProcessNomina = async () => {
    setUploadResult(null)
    let parsed
    try {
      parsed = parseNomina(csvData, fileName)
    } catch (err) {
      setUploadResult({ error: 'El archivo no tiene un formato válido (CSV o JSON)' })
      return
    }
    if (!parsed.length) {
      setUploadResult({ error: 'No se encontraron empleados válidos en el archivo' })
      return
    }
    try {
      const res = await api.post(`/companies/${companyId}/employees/bulk`, { employees: parsed })
      setUploadResult({ count: res.data.count ?? parsed.length })
      // Recargar la lista de empleados
      const list = await api.get(`/companies/${companyId}/employees`)
      const data = Array.isArray(list.data) ? list.data : (list.data.data || list.data.employees || [])
      setEmployees(data)
      setCsvData(null)
      setFileName('')
    } catch (err) {
      setUploadResult({ error: err.response?.data?.error || 'Error al procesar la nómina' })
    }
  }

  // Guardar la edición de un empleado
  const handleEditEmployee = async () => {
    setEditError('')
    if (!editForm?.name || !editForm?.salary) {
      setEditError('Nombre y salario son requeridos')
      return
    }
    try {
      const res = await api.put(`/companies/${companyId}/employees/${editForm.id}`, {
        name: editForm.name,
        ci: editForm.ci,
        email: editForm.email,
        phone: editForm.phone,
        salary: parseFloat(editForm.salary),
        daysWorked: parseInt(editForm.days, 10) || 0,
        limitPct: parseFloat(editForm.limit) || 40,
        active: editForm.active,
      })
      setEmployees(prev => prev.map(e => e.id === editForm.id ? {
        ...e,
        name: res.data.name ?? editForm.name,
        ci: res.data.ci ?? editForm.ci,
        email: res.data.email ?? editForm.email,
        phone: res.data.phone ?? editForm.phone,
        salary: Number(res.data.salary ?? editForm.salary),
        days: res.data.daysWorked ?? editForm.days,
        limit: res.data.limitPct ?? editForm.limit,
        active: res.data.active ?? editForm.active,
      } : e))
      setSelectedEmp(null)
      setEditForm(null)
    } catch (err) {
      setEditError(err.response?.data?.error || 'Error al guardar los cambios')
    }
  }

  const handleAddEmployee = async () => {
    setAddError('')
    if (!addForm.name || !addForm.salary) {
      setAddError('Nombre y salario son requeridos')
      return
    }
    try {
      const res = await api.post(`/companies/${companyId}/employees`, {
        name: addForm.name,
        ci: addForm.ci,
        email: addForm.email,
        phone: addForm.phone,
        salary: parseFloat(addForm.salary),
        deptId: addForm.deptId || null,
        daysWorked: 0,
        limitPct: limitPct,
        active: true,
      })
      const dept = departments.find(d => d !== 'Todos' && (typeof d === 'object' ? d.id === addForm.deptId : false))
      const newEmp = {
        id: res.data.id,
        name: res.data.name,
        ci: res.data.ci,
        email: res.data.email,
        phone: res.data.phone,
        salary: Number(res.data.salary),
        days: res.data.daysWorked || 0,
        dept: typeof dept === 'object' ? dept.name : 'Sin departamento',
        deptId: res.data.deptId,
        active: res.data.active,
        hireDate: res.data.hireDate || new Date().toISOString().split('T')[0],
        limit: res.data.limitPct || limitPct,
      }
      setEmployees(prev => [...prev, newEmp])
      setShowAddModal(false)
      setAddForm({ name: '', ci: '', deptId: '', salary: '', phone: '', email: '' })
    } catch (err) {
      setAddError(err.response?.data?.error || 'Error al guardar empleado')
    }
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Gestión de Empleados</h1>
          <p className="dash-page-sub">Administra quién tiene acceso al beneficio y sus límites de retiro</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>person_add</span>
            Nuevo empleado
          </button>
        </div>
      </div>

      {listError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{listError}</div>}

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)' }}>
            <span className="material-symbols-outlined" style={{ color: '#2563eb' }}>group</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{employees.length}</span>
            <span className="kpi-label">Total empleados</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>check_circle</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{activeCount}</span>
            <span className="kpi-label">Empleados activos</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fee2e2, #fecaca)' }}>
            <span className="material-symbols-outlined" style={{ color: '#dc2626' }}>cancel</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{inactiveCount}</span>
            <span className="kpi-label">Empleados inactivos</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>trending_up</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{monthWithdrawals == null ? '—' : formatSalary(monthWithdrawals)}</span>
            <span className="kpi-label">Retiros del mes</span>
          </div>
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Carga de nómina</h2>
            <span className="dash-card-badge">Módulo 1 — Conexión B2B</span>
          </div>
          <p className="dash-card-desc">
            Sube un archivo <strong>CSV</strong> o <strong>JSON</strong> con la lista de empleados, sueldos y días trabajados.
          </p>
          <div className="upload-area">
            <div className="upload-box">
              <input type="file" accept=".csv,.json" id="file-upload" onChange={handleFile} hidden />
              <label htmlFor="file-upload" className="upload-label">
                <span className="material-symbols-outlined upload-icon">cloud_upload</span>
                <span className="upload-text">{fileName || 'Arrastra o selecciona un archivo CSV o JSON'}</span>
                <span className="btn btn-sm btn-outline" style={{ pointerEvents: 'none' }}>Explorar</span>
              </label>
            </div>
            {csvData && (
              <div className="upload-preview">
                <span className="status-badge success" style={{ gap: 4 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check</span>
                  {fileName} — {csvData.length} bytes
                </span>
                <button className="btn btn-sm btn-primary" onClick={handleProcessNomina}>Procesar nómina</button>
                <button className="btn btn-sm btn-outline" onClick={() => { setCsvData(null); setFileName(''); setUploadResult(null) }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                </button>
              </div>
            )}
            {uploadResult && (
              <div className={`status-badge ${uploadResult.error ? 'error' : 'success'}`} style={{ marginTop: 10, gap: 4 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>{uploadResult.error ? 'error' : 'check_circle'}</span>
                {uploadResult.error || `${uploadResult.count} empleados cargados correctamente`}
              </div>
            )}
          </div>
          <details className="csv-help">
            <summary>Ver formato esperado</summary>
            <pre>{`CSV:
nombre,cedula,sueldo_mensual,dias_trabajados
María Gómez,V-12.345.678,1200,12

JSON:
[{"nombre":"María Gómez","cedula":"V-12.345.678","sueldo_mensual":1200,"dias_trabajados":12}]`}</pre>
          </details>
        </div>

        <div className="dash-card formula-card">
          <div className="dash-card-header">
            <h2>Calculadora de saldo</h2>
            <span className="dash-card-badge">Fórmula en tiempo real</span>
          </div>
          <div className="formula-box">
            <div className="formula">
              <strong>Disponible = (Sueldo ÷ 2 ÷ 15) × Días × %Límite</strong>
            </div>
            <div className="calc-inputs">
              <div className="calc-field">
                <label>Sueldo mensual</label>
                <div className="calc-field-input">
                  <span className="calc-currency">$</span>
                  <input type="number" value={calcSalary} onChange={e => setCalcSalary(Math.max(0, Number(e.target.value)))} />
                </div>
              </div>
              <div className="calc-field">
                <label>Días trabajados</label>
                <input type="number" value={calcDays} onChange={e => setCalcDays(Math.max(0, Math.min(15, Number(e.target.value))))} min="0" max="15" />
              </div>
              <div className="calc-field">
                <label>Límite</label>
                <span className="calc-limit-val">{limitPct}%</span>
              </div>
            </div>
            <div className="formula-row">
              <div className="formula-term">
                <span className="term-label">Sueldo quincenal</span>
                <span className="term-val">{formatSalary(calcSalary / 2)}</span>
              </div>
              <div className="formula-op">÷ 15</div>
              <div className="formula-term">
                <span className="term-label">Valor día</span>
                <span className="term-val">{formatSalary(calcSalary / 2 / 15)}</span>
              </div>
              <div className="formula-op">× {calcDays} días</div>
              <div className="formula-term">
                <span className="term-label">Devengado</span>
                <span className="term-val">{formatSalary((calcSalary / 2 / 15) * calcDays)}</span>
              </div>
              <div className="formula-op">× {limitPct}%</div>
              <div className="formula-term highlight">
                <span className="term-label">Disponible</span>
                <span className="term-val">{formatSalary(((calcSalary / 2 / 15) * calcDays) * (limitPct / 100))}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Límite global de retiro</h2>
          <div className="dash-header-right">
            <span className="dash-card-badge">Aplica a todos los empleados</span>
          </div>
        </div>
        <div className="limit-config">
          <div className="limit-slider">
            <div className="limit-header">
              <label>Porcentaje máximo de la quincena devengada</label>
              <span className="limit-value">{limitPct}%</span>
            </div>
            <div className="limit-control">
              <span className="limit-min">10%</span>
              <input type="range" min="10" max="80" value={limitPct} onChange={e => setLimitPct(Number(e.target.value))} />
              <span className="limit-max">80%</span>
            </div>
            <div className="limit-track-labels">
              <span>Menor riesgo</span>
              <span>Mayor flexibilidad</span>
            </div>
          </div>
          <p className="limit-note">
            Cada empleado puede retirar hasta el <strong>{limitPct}%</strong> de su salario ya trabajado en la quincena actual.
          </p>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Empleados</h2>
          <span className="dash-count">{filtered.length} registros</span>
        </div>

        <div className="dash-toolbar">
          <div className="dash-toolbar-left">
            <div className="filter-chips">
              {departments.map((d, i) => (
                <button key={i} className={`filter-chip ${deptFilter === d ? 'active' : ''}`} onClick={() => { setDeptFilter(d); setPage(1) }}>
                  {getDeptName(d)}
                </button>
              ))}
              <div className="filter-divider" />
              <button className={`filter-chip ${statusFilter === 'todos' ? 'active' : ''}`} onClick={() => { setStatusFilter('todos'); setPage(1) }}>Todos</button>
              <button className={`filter-chip ${statusFilter === 'activos' ? 'active' : ''}`} onClick={() => { setStatusFilter('activos'); setPage(1) }}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check_circle</span>
                Activos
              </button>
              <button className={`filter-chip ${statusFilter === 'inactivos' ? 'active' : ''}`} onClick={() => { setStatusFilter('inactivos'); setPage(1) }}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>cancel</span>
                Inactivos
              </button>
            </div>
          </div>
          <div className="dash-search">
            <span className="material-symbols-outlined dash-search-icon">search</span>
            <input type="text" placeholder="Buscar por nombre, cédula o departamento..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
            {search && (
              <button className="dash-search-clear" onClick={() => setSearch('')}>
                <span className="material-symbols-outlined">close</span>
              </button>
            )}
          </div>
        </div>

        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empleado</th>
                <th>Cédula</th>
                <th>Departamento</th>
                <th>Salario</th>
                <th>Disponible ({limitPct}%)</th>
                <th>Estado</th>
                <th style={{ width: 80 }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {currentPage.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8 }}>search_off</span>
                    No se encontraron empleados
                  </td>
                </tr>
              ) : currentPage.map((emp, idx) => {
                const { maxRetiro } = calcAvailable(emp.salary, emp.days, limitPct)
                const color = avatarColors[emp.id % avatarColors.length]
                const initials = emp.name.split(' ').map(w => w[0]).join('')
                return (
                  <tr key={emp.id}>
                    <td>
                      <div className="emp-cell" style={{ cursor: 'pointer' }} onClick={() => setSelectedEmp(emp)}>
                        <div className="emp-avatar" style={{ background: color }}>{initials}</div>
                        <div>
                          <span className="emp-name">{emp.name}</span>
                          <span className="emp-sub">{emp.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>{emp.ci}</td>
                    <td><span className="dept-badge">{emp.dept}</span></td>
                    <td className="td-monto">{formatSalary(emp.salary)}</td>
                    <td><strong>{formatSalary(maxRetiro)}</strong></td>
                    <td>
                      <span className={`status-badge ${emp.active ? 'success' : 'error'}`}>
                        <span className="material-symbols-outlined status-icon">
                          {emp.active ? 'check_circle' : 'cancel'}
                        </span>
                        {emp.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-outline" onClick={() => setSelectedEmp(emp)} style={{ whiteSpace: 'nowrap' }}>
                        Ver perfil
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_left</span>
              Anterior
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} className={`pagination-page ${page === p ? 'active' : ''}`} onClick={() => setPage(p)}>
                {p}
              </button>
            ))}
            <button className="btn btn-sm btn-outline" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
              Siguiente
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>chevron_right</span>
            </button>
          </div>
        )}
      </div>

      {selectedEmp && (
        <div className="modal-overlay" onClick={() => setSelectedEmp(null)}>
          <div className="modal-card modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-user">
                <div className="emp-avatar" style={{ background: avatarColors[selectedEmp.id % avatarColors.length], width: 40, height: 40, fontSize: '.85rem' }}>
                  {selectedEmp.name.split(' ').map(w => w[0]).join('')}
                </div>
                <div>
                  <h3>{selectedEmp.name}</h3>
                  <span className="modal-header-sub">{selectedEmp.email}</span>
                </div>
              </div>
              <button className="modal-close" onClick={() => setSelectedEmp(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="profile-stats-grid">
                <div className="profile-stat-card">
                  <span className="pstat-icon" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#ea580c', fontSize: 20 }}>payments</span>
                  </span>
                  <div>
                    <span className="pstat-label">Total retirado</span>
                    <span className="pstat-value">
                      {empHistoryLoading ? '...' : formatSalary(empHistory.filter(h => ['paid', 'completed'].includes((h.status || '').toLowerCase())).reduce((s, h) => s + Number(h.amountSent || 0), 0))}
                    </span>
                  </div>
                </div>
                <div className="profile-stat-card">
                  <span className="pstat-icon" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#059669', fontSize: 20 }}>account_balance_wallet</span>
                  </span>
                  <div>
                    <span className="pstat-label">Disponible actual</span>
                    <span className="pstat-value">{formatSalary(calcAvailable(selectedEmp.salary, selectedEmp.days, limitPct).maxRetiro)}</span>
                  </div>
                </div>
                <div className="profile-stat-card">
                  <span className="pstat-icon" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#2563eb', fontSize: 20 }}>calendar_month</span>
                  </span>
                  <div>
                    <span className="pstat-label">Último retiro</span>
                    <span className="pstat-value">
                      {empHistoryLoading ? '...' : (empHistory.find(h => ['paid', 'completed'].includes((h.status || '').toLowerCase()))?.date || 'Sin retiros')}
                    </span>
                  </div>
                </div>
                <div className="profile-stat-card">
                  <span className="pstat-icon" style={{ background: 'linear-gradient(135deg, #ede9fe, #ddd6fe)' }}>
                    <span className="material-symbols-outlined" style={{ color: '#7c3aed', fontSize: 20 }}>percent</span>
                  </span>
                  <div>
                    <span className="pstat-label">Límite personal</span>
                    <span className="pstat-value">{selectedEmp.limit}%</span>
                  </div>
                </div>
              </div>

              <div className="emp-profile">
                <div className="emp-profile-info">
                  <div className="profile-field"><label>Cédula</label><span>{selectedEmp.ci}</span></div>
                  <div className="profile-field"><label>Departamento</label><span className="dept-badge" style={{ display: 'inline-block', width: 'fit-content' }}>{selectedEmp.dept}</span></div>
                  <div className="profile-field"><label>Teléfono</label><span>{selectedEmp.phone}</span></div>
                  <div className="profile-field"><label>Salario mensual</label><span className="td-monto">{formatSalary(selectedEmp.salary)}</span></div>
                  <div className="profile-field"><label>Fecha de ingreso</label><span>{selectedEmp.hireDate}</span></div>
                  <div className="profile-field"><label>Estado</label><span className={`status-badge ${selectedEmp.active ? 'success' : 'error'}`} style={{ width: 'fit-content' }}>{selectedEmp.active ? 'Activo' : 'Inactivo'}</span></div>
                </div>
              </div>

              <div className="profile-section">
                <h4>Historial de retiros</h4>
                <div className="activity-timeline">
                  {empHistoryLoading ? (
                    <p style={{ color: '#9a3412', fontSize: '0.85rem' }}>Cargando historial...</p>
                  ) : empHistory.length === 0 ? (
                    <p style={{ color: '#a8a29e', fontSize: '0.85rem' }}>Este empleado no tiene retiros registrados.</p>
                  ) : empHistory.map((h, i) => {
                    const st = (h.status || '').toLowerCase()
                    const label = st === 'paid' ? 'Pagado' : st === 'completed' ? 'Conciliado' : st === 'pending' ? 'Pendiente' : 'Rechazado'
                    return (
                    <div key={h.id || i} className="timeline-item">
                      <div className="timeline-dot" />
                      <div className="timeline-body">
                        <div className="timeline-header">
                          <span className="timeline-amount td-monto">{formatSalary(h.amountSent)}</span>
                          <span className={`status-badge ${st === 'paid' || st === 'completed' ? 'success' : st === 'pending' ? 'warning' : 'error'}`} style={{ gap: 4 }}>
                            <span className="material-symbols-outlined status-icon">{st === 'paid' || st === 'completed' ? 'check_circle' : st === 'pending' ? 'schedule' : 'cancel'}</span>
                            {label}
                          </span>
                        </div>
                        <div className="timeline-meta">
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>tag</span>
                          {h.reference || h.id?.slice(0, 8)}
                          <span className="timeline-sep">•</span>
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>calendar_today</span>
                          {h.date}
                        </div>
                      </div>
                    </div>
                    )
                  })}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => { setEditError(''); setEditForm({ ...selectedEmp }) }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>edit</span>
                Editar empleado
              </button>
              <button className="btn btn-outline" onClick={() => setSelectedEmp(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {editForm && (
        <div className="modal-overlay" onClick={() => setEditForm(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Editar empleado</h3>
              <button className="modal-close" onClick={() => setEditForm(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              {editError && <div className="auth-error" style={{ marginBottom: 12 }}>{editError}</div>}
              <div className="auth-field">
                <label>Nombre completo *</label>
                <div className="input-wrap">
                  <input type="text" value={editForm.name || ''} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Cédula</label>
                <div className="input-wrap">
                  <input type="text" value={editForm.ci || ''} onChange={e => setEditForm(p => ({ ...p, ci: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Correo electrónico</label>
                <div className="input-wrap">
                  <input type="email" value={editForm.email || ''} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Teléfono</label>
                <div className="input-wrap">
                  <input type="text" value={editForm.phone || ''} onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Salario mensual ($) *</label>
                <div className="input-wrap">
                  <input type="number" min={1} value={editForm.salary ?? ''} onChange={e => setEditForm(p => ({ ...p, salary: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Días trabajados</label>
                <div className="input-wrap">
                  <input type="number" min={0} max={15} value={editForm.days ?? 0} onChange={e => setEditForm(p => ({ ...p, days: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Límite de retiro (%)</label>
                <div className="input-wrap">
                  <input type="number" min={10} max={50} value={editForm.limit ?? 40} onChange={e => setEditForm(p => ({ ...p, limit: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Estado</label>
                <div className="input-wrap">
                  <select value={editForm.active ? 'activo' : 'inactivo'} onChange={e => setEditForm(p => ({ ...p, active: e.target.value === 'activo' }))}>
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setEditForm(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleEditEmployee}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>save</span>
                Guardar cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Agregar empleado</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="modal-body">
              {addError && <div className="auth-error" style={{ marginBottom: 12 }}>{addError}</div>}
              <div className="auth-field">
                <label>Nombre completo *</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">person</span>
                  <input type="text" placeholder="Ej: Juan Pérez" value={addForm.name} onChange={e => setAddForm(p => ({ ...p, name: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Cédula</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">badge</span>
                  <input type="text" placeholder="V-XX.XXX.XXX" value={addForm.ci} onChange={e => setAddForm(p => ({ ...p, ci: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Departamento</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">business</span>
                  <select value={addForm.deptId} onChange={e => setAddForm(p => ({ ...p, deptId: e.target.value }))}>
                    <option value="">Sin departamento</option>
                    {departments.filter(d => d !== 'Todos' && typeof d === 'object').map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="auth-field">
                <label>Salario mensual ($) *</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">attach_money</span>
                  <input type="number" placeholder="0.00" value={addForm.salary} onChange={e => setAddForm(p => ({ ...p, salary: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Teléfono</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">phone</span>
                  <input type="text" placeholder="+58 XXX-XXXXXXX" value={addForm.phone} onChange={e => setAddForm(p => ({ ...p, phone: e.target.value }))} />
                </div>
              </div>
              <div className="auth-field">
                <label>Correo electrónico</label>
                <div className="input-wrap">
                  <span className="material-symbols-outlined input-icon">mail</span>
                  <input type="email" placeholder="correo@empresa.com" value={addForm.email} onChange={e => setAddForm(p => ({ ...p, email: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={handleAddEmployee}>Guardar empleado</button>
              <button className="btn btn-outline" onClick={() => { setShowAddModal(false); setAddError('') }}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Employees
