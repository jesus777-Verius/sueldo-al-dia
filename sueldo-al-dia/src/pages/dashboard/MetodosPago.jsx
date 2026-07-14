import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const TYPE_LABELS = { PagoMovil: 'Pago Móvil', Transferencia: 'Transferencia', Zelle: 'Zelle' }
const emptyWizForm = { bank: '', accountNumber: '', phone: '', holderName: '', holderId: '' }

function MetodosPago() {
  const { user } = useAuth()
  const [showWizard, setShowWizard] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [wizStep, setWizStep] = useState(1)
  const [methods, setMethods] = useState([])
  const [historyData, setHistoryData] = useState([])
  const [wizType, setWizType] = useState(null)
  const [wizForm, setWizForm] = useState(emptyWizForm)
  const [saving, setSaving] = useState(false)

  const isVerified = (m) => m.status === 'verified' || m.verified === true

  const loadMethods = () => {
    if (!user?.companyId) return
    api.get(`/companies/${user.companyId}/payment-methods`).then(r => setMethods(r.data)).catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  useEffect(() => {
    loadMethods()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.companyId])

  // No hay endpoint de historial: lo derivamos de las transacciones de finanzas
  useEffect(() => {
    if (!user?.companyId) return
    api.get(`/companies/${user.companyId}/finances/transactions`)
      .then(r => {
        const raw = Array.isArray(r.data) ? r.data : (r.data?.data ?? r.data?.transactions ?? [])
        setHistoryData(raw.map(t => ({
          fecha: t.fecha ?? t.date ?? '',
          empleado: t.empleado ?? t.name ?? '',
          monto: t.monto ?? t.amount ?? '',
          metodo: t.metodo ?? t.method ?? '',
          ref: t.ref ?? t.reference ?? '',
          estado: t.estado ?? t.status ?? '',
        })))
      })
      .catch(() => setHistoryData([]))
  }, [user?.companyId])

  const handleVerify = (id) => {
    if (!user?.companyId) return
    api.post(`/companies/${user.companyId}/payment-methods/${id}/verify`)
      .then(() => loadMethods())
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const handleDelete = (id) => {
    if (!user?.companyId) return
    api.delete(`/companies/${user.companyId}/payment-methods/${id}`)
      .then(() => setMethods(prev => prev.filter(m => m.id !== id)))
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
  }

  const openWizard = () => {
    setWizType(null)
    setWizForm(emptyWizForm)
    setWizStep(1)
    setShowWizard(true)
  }

  const selectType = (type) => {
    setWizType(type)
    setWizStep(2)
  }

  const handleCreateMethod = () => {
    if (!user?.companyId || !wizType) return
    setSaving(true)
    const body = {
      type: wizType,
      bank: wizForm.bank,
      accountNumber: wizForm.accountNumber,
      phone: wizType === 'PagoMovil' ? wizForm.phone : '',
      holderName: wizForm.holderName,
      holderId: wizForm.holderId,
    }
    api.post(`/companies/${user.companyId}/payment-methods`, body)
      .then(() => {
        setShowWizard(false)
        setWizStep(1)
        setWizType(null)
        setWizForm(emptyWizForm)
        loadMethods()
      })
      .catch(err => setLoadError(err.response?.data?.error || 'Ocurrió un error de conexión'))
      .finally(() => setSaving(false))
  }

  const verifiedCount = methods.filter(isVerified).length

  return (
    <div>
      <div className="dash-page-header">
        <h1>Métodos de Pago</h1>
        <p className="dash-page-sub">Configura las cuentas y métodos para realizar los disbursements a tus empleados</p>
      </div>

      {loadError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{loadError}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #f97316, #fb923c)' }}>
              <span className="material-symbols-outlined">account_balance_wallet</span>
            </div>
            <div className="kpi-trend up">
              <span className="material-symbols-outlined">check_circle</span>
              {methods.length}
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Métodos configurados</span>
            <span className="kpi-value">{methods.length}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #10b981, #34d399)' }}>
              <span className="material-symbols-outlined">verified</span>
            </div>
            <div className="kpi-trend up">
              <span className="material-symbols-outlined">done_all</span>
              {verifiedCount}
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Verificados</span>
            <span className="kpi-value">{verifiedCount}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #8b5cf6, #a78bfa)' }}>
              <span className="material-symbols-outlined">payments</span>
            </div>
            <div className="kpi-trend up">
              <span className="material-symbols-outlined">trending_up</span>
              12%
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Pagos este mes</span>
            <span className="kpi-value">$507</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #06b6d4, #22d3ee)' }}>
              <span className="material-symbols-outlined">receipt</span>
            </div>
            <div className="kpi-trend neutral">
              <span className="material-symbols-outlined">receipt_long</span>
              $1.50
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Comisión promedio</span>
            <span className="kpi-value">Por pago</span>
          </div>
        </div>
      </div>

      <div className="dash-card-grid">
        {methods.map((m) => {
          const verified = isVerified(m)
          const isPagoMovil = m.type === 'PagoMovil'
          return (
          <div key={m.id} className="dash-card method-card">
            <div className="method-card-h">
              <div className="method-icon-wrap" style={{ background: isPagoMovil ? 'linear-gradient(135deg, #f97316, #fb923c)' : 'linear-gradient(135deg, #8b5cf6, #a78bfa)' }}>
                <span className="material-symbols-outlined">{isPagoMovil ? 'phone_iphone' : 'account_balance'}</span>
              </div>
              <div className="method-card-info">
                <h3>{TYPE_LABELS[m.type] ?? m.type}</h3>
                <span className={`method-badge ${verified ? 'verified' : 'pending'}`}>{verified ? 'Verificado' : 'Pendiente'}</span>
              </div>
            </div>
            <p className="dash-card-desc">{m.holderName ? `Titular: ${m.holderName}` : ''}</p>
            <div className="method-details">
              {m.bank && (
                <div className="method-field"><label>Banco</label><input type="text" value={m.bank} readOnly /></div>
              )}
              {isPagoMovil ? (
                <div className="method-field"><label>Teléfono</label><input type="text" value={m.phone ?? ''} readOnly /></div>
              ) : (
                <div className="method-field"><label>Número de cuenta</label><input type="text" value={m.accountNumber ?? ''} readOnly /></div>
              )}
              {m.holderId && (
                <div className="method-field"><label>Cédula / RIF</label><input type="text" value={m.holderId} readOnly /></div>
              )}
            </div>
            <div className="method-footer">
              <div className={`method-status ${verified ? 'active' : 'inactive'}`}>
                <span className={`status-dot ${verified ? 'active' : ''}`} />
                {verified ? 'Activo y verificado' : 'Pendiente de verificación'}
              </div>
              {verified ? (
                <button className="btn btn-sm btn-outline" onClick={() => handleDelete(m.id)}>Eliminar</button>
              ) : (
                <button className="btn btn-sm btn-primary" onClick={() => handleVerify(m.id)}>Verificar cuenta</button>
              )}
            </div>
          </div>
          )
        })}
      </div>

      {!showWizard ? (
        <div className="dash-card" style={{ textAlign: 'center', padding: 32 }}>
          <button className="btn btn-outline" onClick={openWizard}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            Agregar otro método de pago
          </button>
        </div>
      ) : (
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Nuevo método de pago</h2>
            <div className="wizard-steps">
              <div className={`ws-step ${wizStep >= 1 ? 'done' : ''} ${wizStep === 1 ? 'active' : ''}`}>
                <span className="ws-num">1</span>
                <span>Tipo</span>
              </div>
              <div className="ws-line" />
              <div className={`ws-step ${wizStep >= 2 ? 'done' : ''} ${wizStep === 2 ? 'active' : ''}`}>
                <span className="ws-num">2</span>
                <span>Datos</span>
              </div>
              <div className="ws-line" />
              <div className={`ws-step ${wizStep >= 3 ? 'done' : ''} ${wizStep === 3 ? 'active' : ''}`}>
                <span className="ws-num">3</span>
                <span>Confirmar</span>
              </div>
            </div>
          </div>

          {wizStep === 1 && (
            <div className="wizard-content">
              <p className="dash-card-desc">Selecciona el tipo de método de pago que deseas agregar.</p>
              <div className="wiz-type-grid">
                <button className={`wiz-type-card ${wizType === 'PagoMovil' ? 'active' : ''}`} onClick={() => selectType('PagoMovil')}>
                  <span className="material-symbols-outlined">phone_iphone</span>
                  <strong>Pago Móvil</strong>
                  <span>Envío inmediato a teléfono</span>
                </button>
                <button className={`wiz-type-card ${wizType === 'Transferencia' ? 'active' : ''}`} onClick={() => selectType('Transferencia')}>
                  <span className="material-symbols-outlined">account_balance</span>
                  <strong>Transferencia</strong>
                  <span>Depósito a cuenta bancaria</span>
                </button>
                <button className={`wiz-type-card ${wizType === 'Zelle' ? 'active' : ''}`} onClick={() => selectType('Zelle')}>
                  <span className="material-symbols-outlined">currency_exchange</span>
                  <strong>Zelle</strong>
                  <span>Transferencia internacional</span>
                </button>
              </div>
            </div>
          )}

          {wizStep === 2 && (
            <div className="wizard-content">
              <div className="perfil-grid">
                <div className="perfil-field">
                  <label>Banco</label>
                  <select value={wizForm.bank} onChange={e => setWizForm(f => ({ ...f, bank: e.target.value }))}>
                    <option value="">Selecciona un banco</option>
                    <option value="Mercantil Banco">Mercantil Banco</option>
                    <option value="Banco Provincial">Banco Provincial</option>
                    <option value="Banco de Venezuela">Banco de Venezuela</option>
                  </select>
                </div>
                <div className="perfil-field">
                  <label>{wizType === 'PagoMovil' ? 'Teléfono' : 'Número de cuenta'}</label>
                  {wizType === 'PagoMovil' ? (
                    <input type="text" placeholder="0414-XXXXXXX" value={wizForm.phone} onChange={e => setWizForm(f => ({ ...f, phone: e.target.value }))} />
                  ) : (
                    <input type="text" placeholder="Número de cuenta" value={wizForm.accountNumber} onChange={e => setWizForm(f => ({ ...f, accountNumber: e.target.value }))} />
                  )}
                </div>
                <div className="perfil-field">
                  <label>Titular</label>
                  <input type="text" placeholder="Nombre del titular" value={wizForm.holderName} onChange={e => setWizForm(f => ({ ...f, holderName: e.target.value }))} />
                </div>
                <div className="perfil-field">
                  <label>Cédula / RIF</label>
                  <input type="text" placeholder="Cédula o RIF del titular" value={wizForm.holderId} onChange={e => setWizForm(f => ({ ...f, holderId: e.target.value }))} />
                </div>
              </div>
            </div>
          )}

          {wizStep === 3 && (
            <div className="wizard-content">
              <div className="wiz-confirm">
                <span className="material-symbols-outlined wiz-check">check_circle</span>
                <h3>¿Estás seguro de agregar este método?</h3>
                <p>El método quedará pendiente de verificación. Podrás usarlo una vez verificado.</p>
                <div className="method-details" style={{ marginTop: 16, textAlign: 'left' }}>
                  <div className="method-field"><label>Tipo</label><input type="text" value={TYPE_LABELS[wizType] ?? ''} readOnly /></div>
                  {wizForm.bank && <div className="method-field"><label>Banco</label><input type="text" value={wizForm.bank} readOnly /></div>}
                  <div className="method-field"><label>{wizType === 'PagoMovil' ? 'Teléfono' : 'Número de cuenta'}</label><input type="text" value={wizType === 'PagoMovil' ? wizForm.phone : wizForm.accountNumber} readOnly /></div>
                  <div className="method-field"><label>Titular</label><input type="text" value={wizForm.holderName} readOnly /></div>
                  <div className="method-field"><label>Cédula / RIF</label><input type="text" value={wizForm.holderId} readOnly /></div>
                </div>
              </div>
            </div>
          )}

          <div className="wizard-actions">
            {wizStep > 1 && (
              <button className="btn btn-outline" onClick={() => setWizStep(s => s - 1)}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
                Anterior
              </button>
            )}
            {wizStep < 3 ? (
              <button className="btn btn-primary" disabled={wizStep === 1 && !wizType} onClick={() => setWizStep(s => s + 1)}>
                Siguiente
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" disabled={saving} onClick={handleCreateMethod}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>check</span>
                  Confirmar y guardar
                </button>
                <button className="btn btn-outline" onClick={() => { setShowWizard(false); setWizStep(1); setWizType(null); setWizForm(emptyWizForm) }}>Cancelar</button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Historial de pagos</h2>
          <span className="dash-card-badge">{historyData.length} transacciones</span>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Empleado</th>
                <th>Monto</th>
                <th>Método</th>
                <th>Referencia</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {historyData.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 8 }}>receipt_long</span>
                    No hay transacciones registradas aún
                  </td>
                </tr>
              ) : historyData.map((h, i) => (
                <tr key={i}>
                  <td>{h.fecha}</td>
                  <td><span className="emp-name">{h.empleado}</span></td>
                  <td className="td-monto">{h.monto}</td>
                  <td>{h.metodo}</td>
                  <td className="td-ref">{h.ref}</td>
                  <td><span className={`status-badge ${h.estado === 'Pagado' || h.estado === 'completado' ? 'success' : 'error'}`}>{h.estado}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default MetodosPago
