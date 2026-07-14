import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const KYC_STATUS_ES = {
  pending: 'Pendiente',
  in_review: 'En revisión',
  approved: 'Aprobado',
  rejected: 'Rechazado'
}

function AdminVerificaciones() {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [kycStats, setKycStats] = useState(null)
  
  // Filtros
  const [kycFilter, setKycFilter] = useState('')
  const [issuesOnly, setIssuesOnly] = useState(false)
  const [search, setSearch] = useState('')
  
  // Toast
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })

  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')
      
      const params = {}
      if (kycFilter) params.kycStatus = kycFilter
      if (search) params.search = search
      
      const [companiesRes, statsRes] = await Promise.all([
        api.get('/admin/companies/advanced', { params }),
        api.get('/admin/kyc-stats')
      ])
      
      let result = Array.isArray(companiesRes.data) ? companiesRes.data : []
      if (issuesOnly) {
        result = result.filter(c => c.hasIssues || c.kycStatus === 'rejected')
      }
      
      setCompanies(result)
      setKycStats(statsRes.data)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudieron cargar los datos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [kycFilter, issuesOnly])

  const handleUpdateKYC = async (companyId, newStatus) => {
    try {
      setError('')
      await api.patch(`/companies/${companyId}/status`, { kycStatus: newStatus })
      
      setCompanies(prev => prev.map(c => 
        c.id === companyId ? { ...c, kycStatus: newStatus } : c
      ))
      
      setToast({ show: true, message: 'Estado KYC actualizado', type: 'success' })
      
      // Recargar stats
      const statsRes = await api.get('/admin/kyc-stats')
      setKycStats(statsRes.data)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo actualizar el estado KYC')
    }
  }

  const handleSearch = () => {
    fetchData()
  }

  const clearFilters = () => {
    setKycFilter('')
    setIssuesOnly(false)
    setSearch('')
  }

  const activeFiltersCount = [kycFilter, issuesOnly, search].filter(Boolean).length

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <div style={{ textAlign: 'center', color: '#78716c' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
          Cargando verificaciones...
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="dash-page-header">
        <h1>Verificaciones KYC</h1>
        <p className="dash-page-sub">Gestiona las verificaciones KYC de empresas y empleados</p>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {/* Estadísticas KYC */}
      {kycStats && (
        <>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#292524', marginBottom: 12 }}>Empresas</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 24 }}>
            <StatCard icon="pending_actions" label="KYC Pendientes" value={kycStats.companies.pending} color="#f59e0b" />
            <StatCard icon="rate_review" label="En Revisión" value={kycStats.companies.in_review} color="#3b82f6" />
            <StatCard icon="verified" label="Aprobados" value={kycStats.companies.approved} color="#10b981" />
            <StatCard icon="cancel" label="Rechazados" value={kycStats.companies.rejected} color="#ef4444" />
          </div>

          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#292524', marginBottom: 12 }}>Empleados</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 24 }}>
            <StatCard icon="pending_actions" label="KYC Pendientes" value={kycStats.employees.pending} color="#f59e0b" />
            <StatCard icon="rate_review" label="En Revisión" value={kycStats.employees.in_review} color="#3b82f6" />
            <StatCard icon="verified" label="Aprobados" value={kycStats.employees.approved} color="#10b981" />
            <StatCard icon="cancel" label="Rechazados" value={kycStats.employees.rejected} color="#ef4444" />
          </div>
        </>
      )}

      {/* Filtros */}
      <div className="dash-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div style={{ flex: '1 1 200px', minWidth: 200 }}>
            <input
              type="text"
              placeholder="Buscar empresa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              style={{ width: '100%', padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid #e7e5e4', fontSize: '0.875rem' }}
            />
          </div>

          <button className="btn btn-primary" onClick={handleSearch}>Buscar</button>

          <select
            value={kycFilter}
            onChange={(e) => setKycFilter(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', borderRadius: 8, border: '1px solid #e7e5e4', fontSize: '0.875rem' }}
          >
            <option value="">KYC: Todos</option>
            <option value="pending">Pendiente</option>
            <option value="in_review">En revisión</option>
            <option value="approved">Aprobado</option>
            <option value="rejected">Rechazado</option>
          </select>

          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.875rem' }}>
            <input
              type="checkbox"
              checked={issuesOnly}
              onChange={(e) => setIssuesOnly(e.target.checked)}
            />
            Solo con problemas
          </label>

          {activeFiltersCount > 0 && (
            <button onClick={clearFilters} className="btn btn-sm btn-outline" style={{ marginLeft: 'auto' }}>
              Limpiar filtros ({activeFiltersCount})
            </button>
          )}
        </div>
      </div>

      {/* Tabla de empresas */}
      <div className="dash-card">
        <div style={{ padding: '1rem', borderBottom: '1px solid #e7e5e4' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#292524' }}>Empresas Registradas</h3>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>RIF</th>
                <th>Empleados</th>
                <th>Estado KYC</th>
                <th>Fecha Completado</th>
                <th>Tickets Abiertos</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {companies.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 40, color: '#a8a29e' }}>
                    {search || kycFilter || issuesOnly
                      ? 'No se encontraron empresas con los filtros aplicados'
                      : 'No hay empresas registradas'}
                  </td>
                </tr>
              ) : (
                companies.map(company => {
                  const kycSt = company.kycStatus || 'pending'
                  const hasIssues = company.hasIssues || company.openTickets > 0 || kycSt === 'rejected'
                  
                  return (
                    <tr key={company.id} style={hasIssues ? { background: '#fef2f2' } : {}}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {hasIssues && (
                            <span className="material-symbols-outlined" style={{ color: '#ef4444', fontSize: '1.2rem' }}>
                              warning
                            </span>
                          )}
                          <span className="emp-name">{company.name}</span>
                        </div>
                      </td>
                      <td>{company.rif}</td>
                      <td>{company.employees || 0}</td>
                      <td>
                        <span className={`status-badge ${
                          kycSt === 'approved' ? 'success' : 
                          kycSt === 'rejected' ? 'error' : 
                          kycSt === 'in_review' ? 'warning' : ''
                        }`}>
                          {KYC_STATUS_ES[kycSt] || kycSt}
                        </span>
                      </td>
                      <td>
                        {company.kycCompletedAt 
                          ? new Date(company.kycCompletedAt).toLocaleDateString('es-VE')
                          : '—'}
                      </td>
                      <td>
                        {company.openTickets > 0 ? (
                          <span style={{ color: '#ef4444', fontWeight: 600 }}>
                            {company.openTickets}
                          </span>
                        ) : (
                          <span style={{ color: '#78716c' }}>0</span>
                        )}
                      </td>
                      <td>
                        <div className="action-btns">
                          {kycSt === 'pending' && (
                            <>
                              <button 
                                className="btn btn-sm btn-outline"
                                style={{ borderColor: '#3b82f6', color: '#3b82f6' }}
                                onClick={() => handleUpdateKYC(company.id, 'in_review')}
                              >
                                Revisar
                              </button>
                              <button 
                                className="btn btn-sm btn-primary"
                                onClick={() => handleUpdateKYC(company.id, 'approved')}
                              >
                                Aprobar
                              </button>
                            </>
                          )}
                          {kycSt === 'in_review' && (
                            <>
                              <button 
                                className="btn btn-sm btn-primary"
                                onClick={() => handleUpdateKYC(company.id, 'approved')}
                              >
                                Aprobar
                              </button>
                              <button 
                                className="btn btn-sm btn-outline"
                                style={{ borderColor: '#ef4444', color: '#ef4444' }}
                                onClick={() => handleUpdateKYC(company.id, 'rejected')}
                              >
                                Rechazar
                              </button>
                            </>
                          )}
                          {kycSt === 'rejected' && (
                            <button 
                              className="btn btn-sm btn-outline"
                              style={{ borderColor: '#10b981', color: '#10b981' }}
                              onClick={() => handleUpdateKYC(company.id, 'in_review')}
                            >
                              Revisar de nuevo
                            </button>
                          )}
                          {kycSt === 'approved' && (
                            <span style={{ color: '#10b981', fontSize: '0.875rem', fontWeight: 600 }}>
                              ✓ Verificado
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        
        <div style={{ padding: '1rem', borderTop: '1px solid #e7e5e4', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: '0.875rem', color: '#78716c' }}>
            Mostrando {companies.length} empresas
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast.show && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ show: false, message: '', type: 'success' })}
        />
      )}
    </div>
  )
}

function StatCard({ icon, label, value, color }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 14, padding: '0.9rem 1.1rem', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 11, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="material-symbols-outlined" style={{ color }}>{icon}</span>
      </div>
      <div>
        <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#431407' }}>{value}</div>
        <div style={{ fontSize: '0.76rem', color: '#78716c' }}>{label}</div>
      </div>
    </div>
  )
}

export default AdminVerificaciones
