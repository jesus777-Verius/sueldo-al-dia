import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

function FindCompany() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [companies, setCompanies] = useState([])
  const [searching, setSearching] = useState(false)
  const [myRequests, setMyRequests] = useState([])
  const [loadingRequests, setLoadingRequests] = useState(true)
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [requestForm, setRequestForm] = useState({
    position: '',
    departmentName: '',
    hireDate: '',
    monthlySalary: '',
    message: '',
  })
  const [sendingRequest, setSendingRequest] = useState(false)
  const [error, setError] = useState('')
  const [requestSuccess, setRequestSuccess] = useState('')

  // Cargar mis solicitudes al inicio
  useEffect(() => {
    loadMyRequests()
  }, [])

  const loadMyRequests = async () => {
    setLoadingRequests(true)
    try {
      const res = await api.get('/employee-requests/my-requests')
      setMyRequests(res.data)
    } catch (err) {
      console.error('Error al cargar solicitudes:', err)
    } finally {
      setLoadingRequests(false)
    }
  }

  const handleSearch = async () => {
    if (!search || search.trim().length < 2) {
      setError('Ingresa al menos 2 caracteres para buscar')
      return
    }

    setSearching(true)
    setError('')

    try {
      const res = await api.get('/employee-requests/companies/search', {
        params: { q: search.trim() },
      })
      setCompanies(res.data)
      if (res.data.length === 0) {
        setError('No se encontraron empresas con ese criterio')
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error al buscar empresas')
      setCompanies([])
    } finally {
      setSearching(false)
    }
  }

  const openRequestModal = (company) => {
    setSelectedCompany(company)
    setShowRequestModal(true)
    setRequestForm({
      position: '',
      departmentName: '',
      hireDate: '',
      monthlySalary: '',
      message: '',
    })
    setError('')
  }

  const handleRequestChange = (e) => {
    const { name, value } = e.target
    setRequestForm(prev => ({ ...prev, [name]: value }))
    setError('')
  }

  const sendRequest = async () => {
    setError('')

    if (!requestForm.position || !requestForm.monthlySalary) {
      setError('Debes indicar tu cargo y salario mensual')
      return
    }

    setSendingRequest(true)

    try {
      await api.post('/employee-requests/request', {
        companyId: selectedCompany.id,
        ...requestForm,
      })

      // Recargar solicitudes
      await loadMyRequests()

      // Cerrar modal
      setShowRequestModal(false)
      setSelectedCompany(null)

      // Mostrar mensaje de éxito
      setRequestSuccess(`Solicitud enviada a ${selectedCompany.commercialName || selectedCompany.businessName}`)
      setTimeout(() => setRequestSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al enviar la solicitud')
    } finally {
      setSendingRequest(false)
    }
  }

  const getRequestStatus = (companyId) => {
    return myRequests.find(r => r.companyId === companyId)
  }

  const statusLabels = {
    pending: { label: 'Pendiente', color: '#f59e0b', icon: 'pending' },
    approved: { label: 'Aprobada', color: '#16a34a', icon: 'check_circle' },
    rejected: { label: 'Rechazada', color: '#dc2626', icon: 'cancel' },
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem' }}>
          <button
            onClick={() => navigate('/empleado')}
            aria-label="Volver al portal"
            style={{
              background: 'white',
              border: 'none',
              borderRadius: '50%',
              width: 40,
              height: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              marginRight: '1rem',
              flexShrink: 0,
            }}
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div style={{ textAlign: 'center', flex: 1 }}>
            <h1 style={{ color: '#ea580c', fontSize: '2rem', marginBottom: '0.5rem' }}>Encuentra tu Empresa</h1>
            <p style={{ color: '#9a3412', fontSize: '1rem' }}>Busca y solicita vincularte a la empresa donde trabajas</p>
          </div>
          <div style={{ width: 40 }}></div>
        </div>

        {requestSuccess && (
          <div style={{ background: '#d1fae5', color: '#065f46', padding: '1rem 1.5rem', borderRadius: 12, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', border: '1px solid #a7f3d0' }}>
            <span className="material-symbols-outlined">check_circle</span>
            <span style={{ fontWeight: 600 }}>{requestSuccess}</span>
          </div>
        )}

        {/* Search Bar */}
        <div style={{ background: 'white', padding: '1.5rem', borderRadius: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.08)', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <span className="material-symbols-outlined" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}>search</span>
              <input
                type="text"
                placeholder="Buscar por nombre o RIF de la empresa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem 0.75rem 2.75rem',
                  border: '2px solid #e5e7eb',
                  borderRadius: 10,
                  fontSize: '1rem',
                  outline: 'none',
                }}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={handleSearch}
              disabled={searching || !search.trim()}
              style={{ whiteSpace: 'nowrap' }}
            >
              <span className="material-symbols-outlined">search</span>
              {searching ? 'Buscando...' : 'Buscar'}
            </button>
          </div>

          {error && (
            <div className="auth-error" style={{ marginTop: '1rem' }}>{error}</div>
          )}
        </div>

        {/* My Requests Section */}
        {myRequests.length > 0 && (
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.08)', marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1.25rem', color: '#7c2d12', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="material-symbols-outlined">history</span>
              Mis Solicitudes ({myRequests.length})
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {myRequests.map(req => {
                const status = statusLabels[req.status]
                return (
                  <div key={req.id} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    background: '#f8fafc',
                    borderRadius: 10,
                    border: '1px solid #e5e7eb',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{
                        width: 48,
                        height: 48,
                        borderRadius: 10,
                        background: 'linear-gradient(135deg, #ffedd5, #fed7aa)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>business</span>
                      </div>
                      <div>
                        <strong style={{ color: '#1e293b', display: 'block' }}>
                          {req.Company?.commercialName || req.Company?.businessName}
                        </strong>
                        <small style={{ color: '#64748b' }}>
                          {req.position && `${req.position} • `}
                          {new Date(req.requestDate).toLocaleDateString('es-VE')}
                        </small>
                      </div>
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.5rem 1rem',
                      background: status.color + '20',
                      borderRadius: 8,
                      color: status.color,
                      fontWeight: 600,
                      fontSize: '0.85rem',
                    }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{status.icon}</span>
                      {status.label}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Search Results */}
        {companies.length > 0 && (
          <div style={{ background: 'white', padding: '1.5rem', borderRadius: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
            <h2 style={{ fontSize: '1.25rem', color: '#7c2d12', marginBottom: '1rem' }}>
              Resultados ({companies.length})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
              {companies.map(company => {
                const existingRequest = getRequestStatus(company.id)
                return (
                  <div key={company.id} style={{
                    padding: '1.5rem',
                    border: '2px solid #fed7aa',
                    borderRadius: 12,
                    background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      {company.logo ? (
                        <img src={company.logo} alt={company.businessName} style={{ width: 56, height: 56, borderRadius: 10, objectFit: 'cover' }} />
                      ) : (
                        <div style={{
                          width: 56,
                          height: 56,
                          borderRadius: 10,
                          background: 'linear-gradient(135deg, #ffedd5, #fed7aa)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <span className="material-symbols-outlined" style={{ color: '#ea580c', fontSize: 32 }}>business</span>
                        </div>
                      )}
                      <div style={{ flex: 1 }}>
                        <strong style={{ display: 'block', color: '#7c2d12', fontSize: '1.05rem' }}>
                          {company.commercialName || company.businessName}
                        </strong>
                        <small style={{ color: '#b45309' }}>RIF: {company.rif}</small>
                      </div>
                    </div>

                    {company.sector && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#92400e', fontSize: '0.85rem' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>category</span>
                        {company.sector}
                      </div>
                    )}

                    {existingRequest ? (
                      <div style={{
                        padding: '0.75rem',
                        background: statusLabels[existingRequest.status].color + '20',
                        borderRadius: 8,
                        color: statusLabels[existingRequest.status].color,
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        textAlign: 'center',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                      }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                          {statusLabels[existingRequest.status].icon}
                        </span>
                        Solicitud {statusLabels[existingRequest.status].label}
                      </div>
                    ) : (
                      <button
                        className="btn btn-primary"
                        onClick={() => openRequestModal(company)}
                        style={{ width: '100%' }}
                      >
                        <span className="material-symbols-outlined">person_add</span>
                        Enviar solicitud
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!searching && companies.length === 0 && !error && (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#b45309' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 64, display: 'block', marginBottom: '1rem', color: '#fdba74' }}>
              search
            </span>
            <p style={{ fontSize: '1.1rem' }}>Busca tu empresa por nombre o RIF</p>
            <p style={{ fontSize: '0.9rem', color: '#d97706' }}>Solo aparecerán empresas verificadas y activas</p>
          </div>
        )}

        {/* Request Modal */}
        {showRequestModal && selectedCompany && (
          <div className="modal-overlay" onClick={() => setShowRequestModal(false)}>
            <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
              <div className="modal-header">
                <div>
                  <h3>Enviar Solicitud</h3>
                  <p style={{ fontSize: '0.9rem', color: '#64748b', margin: '0.25rem 0 0' }}>
                    {selectedCompany.commercialName || selectedCompany.businessName}
                  </p>
                </div>
                <button className="modal-close" onClick={() => setShowRequestModal(false)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="modal-body">
                {error && <div className="auth-error" style={{ marginBottom: '1rem' }}>{error}</div>}

                <div className="auth-field">
                  <label>Cargo que ocupas *</label>
                  <input
                    type="text"
                    name="position"
                    value={requestForm.position}
                    onChange={handleRequestChange}
                    placeholder="Ej: Analista, Gerente, Asistente..."
                  />
                </div>

                <div className="auth-field">
                  <label>Departamento</label>
                  <input
                    type="text"
                    name="departmentName"
                    value={requestForm.departmentName}
                    onChange={handleRequestChange}
                    placeholder="Ej: Ventas, Administración, IT..."
                  />
                </div>

                <div className="auth-field">
                  <label>Fecha de ingreso</label>
                  <input
                    type="date"
                    name="hireDate"
                    value={requestForm.hireDate}
                    onChange={handleRequestChange}
                  />
                </div>

                <div className="auth-field">
                  <label>Salario mensual (USD) *</label>
                  <input
                    type="number"
                    name="monthlySalary"
                    value={requestForm.monthlySalary}
                    onChange={handleRequestChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div className="auth-field">
                  <label>Mensaje (opcional)</label>
                  <textarea
                    name="message"
                    value={requestForm.message}
                    onChange={handleRequestChange}
                    rows="3"
                    placeholder="Escribe un mensaje para la empresa..."
                  />
                </div>

                <div style={{ background: '#dbeafe', padding: '1rem', borderRadius: 8, fontSize: '0.85rem', color: '#1e40af' }}>
                  <strong>Nota:</strong> La empresa recibirá tu solicitud y podrá aprobarla o rechazarla. Te notificaremos cuando haya una respuesta.
                </div>
              </div>

              <div className="modal-footer">
                <button className="btn btn-outline" onClick={() => setShowRequestModal(false)} disabled={sendingRequest}>
                  Cancelar
                </button>
                <button className="btn btn-primary" onClick={sendRequest} disabled={sendingRequest}>
                  {sendingRequest ? 'Enviando...' : 'Enviar solicitud'}
                  <span className="material-symbols-outlined">send</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default FindCompany
