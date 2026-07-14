import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import SecurityPanel from '../../components/SecurityPanel'

const tabs = ['Información general', 'Contacto', 'Configuración']

function PerfilEmpresa() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState(0)
  const [profile, setProfile] = useState(null)
  const [savedProfile, setSavedProfile] = useState(null)
  const [kpis, setKpis] = useState({ employees: null, departments: null, integrations: null })
  const [error, setError] = useState('')
  const [saveMsg, setSaveMsg] = useState('')

  const loadProfile = () => {
    api.get('/companies/me').then(r => { setProfile(r.data); setSavedProfile(r.data) })
      .catch(err => setError(err.response?.data?.error || 'No se pudo cargar el perfil de la empresa'))
  }

  useEffect(() => {
    loadProfile()
    if (!user?.companyId) return
    // KPIs reales
    api.get(`/companies/${user.companyId}/employees`).then(r => {
      const list = Array.isArray(r.data) ? r.data : (r.data.data ?? [])
      setKpis(k => ({ ...k, employees: list.filter(e => e.active !== false).length }))
    }).catch(() => {})
    api.get(`/companies/${user.companyId}/departments`).then(r => {
      const list = Array.isArray(r.data) ? r.data : (r.data.data ?? [])
      setKpis(k => ({ ...k, departments: list.length }))
    }).catch(() => {})
    api.get(`/companies/${user.companyId}/integrations`).then(r => {
      setKpis(k => ({ ...k, integrations: r.data?.connected ? 1 : 0 }))
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.companyId])

  const p = profile ?? {}

  const handleSave = () => {
    setError('')
    setSaveMsg('')
    api.put('/companies/me', profile)
      .then(r => { setProfile(r.data); setSavedProfile(r.data); setSaveMsg('Perfil guardado correctamente'); setTimeout(() => setSaveMsg(''), 3000) })
      .catch(err => setError(err.response?.data?.error || 'No se pudo guardar el perfil'))
  }

  const handleCancel = () => {
    if (savedProfile) setProfile(savedProfile)
    else loadProfile()
  }

  const updateField = (field, value) => {
    setProfile(prev => ({ ...(prev ?? {}), [field]: value }))
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result
      const next = { ...(profile ?? {}), logo: dataUrl }
      setProfile(next)
      api.put('/companies/me', next).then(r => { setProfile(r.data); setSavedProfile(r.data) }).catch(() => {})
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleLogoRemove = () => {
    const next = { ...(profile ?? {}), logo: null }
    setProfile(next)
    api.put('/companies/me', next).then(r => { setProfile(r.data); setSavedProfile(r.data) }).catch(() => {})
  }

  return (
    <div>
      <div className="dash-page-header">
        <h1>Perfil de la Empresa</h1>
        <p className="dash-page-sub">Administra los datos de tu empresa y la configuración general</p>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #f97316, #fb923c)' }}>
              <span className="material-symbols-outlined">business</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Empleados activos</span>
            <span className="kpi-value">{kpis.employees ?? '...'}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fb923c, #fdba74)' }}>
              <span className="material-symbols-outlined">groups</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Departamentos</span>
            <span className="kpi-value">{kpis.departments ?? '...'}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ea580c, #f97316)' }}>
              <span className="material-symbols-outlined">verified</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Estado de la empresa</span>
            <span className="kpi-value" style={{ fontSize: '1.1rem', textTransform: 'capitalize' }}>{p.status || '...'}</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fdba74, #fed7aa)' }}>
              <span className="material-symbols-outlined" style={{ color: '#9a3412' }}>api</span>
            </div>
          </div>
          <div className="kpi-body">
            <span className="kpi-label">Integraciones activas</span>
            <span className="kpi-value">{kpis.integrations ?? '...'}</span>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Logo de la empresa</h2>
        </div>
        <p className="dash-card-desc">Sube el logo que aparecerá en los portales de empleados y en las comunicaciones.</p>
        <div className="logo-upload">
          <div className="logo-preview">
            {p.logo
              ? <img src={p.logo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              : <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#cbd5e1' }}>business</span>}
          </div>
          <div className="logo-actions">
            <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>upload</span>
              Subir logo
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleLogoUpload} />
            </label>
            <button className="btn btn-outline" style={{ color: '#ef4444', borderColor: '#fca5a5' }} onClick={handleLogoRemove}>Eliminar</button>
          </div>
        </div>
      </div>

      <div className="dash-card">
        <div className="perfil-tabs">
          {tabs.map((t, i) => (
            <button key={i} className={`perfil-tab ${i === activeTab ? 'active' : ''}`} onClick={() => setActiveTab(i)}>
              {t}
            </button>
          ))}
        </div>

        {activeTab === 0 && (
          <div className="perfil-grid" style={{ marginTop: 20 }}>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">badge</span>
              <div className="field-wrap">
                <label>RIF</label>
                <input type="text" value={p.rif ?? ''} onChange={e => updateField('rif', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">description</span>
              <div className="field-wrap">
                <label>Razón social</label>
                <input type="text" value={p.businessName ?? ''} onChange={e => updateField('businessName', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">store</span>
              <div className="field-wrap">
                <label>Nombre comercial</label>
                <input type="text" value={p.commercialName ?? ''} onChange={e => updateField('commercialName', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">category</span>
              <div className="field-wrap">
                <label>Sector</label>
                <select value={p.sector ?? 'tech'} onChange={e => updateField('sector', e.target.value)}>
                  <option value="tech">Tecnología</option>
                  <option value="retail">Retail</option>
                  <option value="manufacturing">Manufactura</option>
                  <option value="services">Servicios</option>
                  <option value="other">Otro</option>
                </select>
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">calendar_month</span>
              <div className="field-wrap">
                <label>Fecha de constitución</label>
                <input type="date" value={p.constitutionDate ?? ''} onChange={e => updateField('constitutionDate', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">language</span>
              <div className="field-wrap">
                <label>País</label>
                <select value={p.country ?? 'VE'} onChange={e => updateField('country', e.target.value)}>
                  <option value="VE">Venezuela</option>
                  <option value="CO">Colombia</option>
                  <option value="MX">México</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {activeTab === 1 && (
          <div className="perfil-grid" style={{ marginTop: 20 }}>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">call</span>
              <div className="field-wrap">
                <label>Teléfono principal</label>
                <input type="tel" value={p.phone ?? ''} onChange={e => updateField('phone', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">smartphone</span>
              <div className="field-wrap">
                <label>Teléfono secundario</label>
                <input type="tel" value={p.secondaryPhone ?? ''} onChange={e => updateField('secondaryPhone', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">mail</span>
              <div className="field-wrap">
                <label>Correo electrónico</label>
                <input type="email" value={p.email ?? ''} onChange={e => updateField('email', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">public</span>
              <div className="field-wrap">
                <label>Sitio web</label>
                <input type="url" value={p.website ?? ''} onChange={e => updateField('website', e.target.value)} />
              </div>
            </div>
            <div className="perfil-field full with-icon">
              <span className="material-symbols-outlined field-icon">location_on</span>
              <div className="field-wrap">
                <label>Dirección fiscal</label>
                <input type="text" value={p.fiscalAddress ?? ''} onChange={e => updateField('fiscalAddress', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 2 && (
          <div className="perfil-grid" style={{ marginTop: 20 }}>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">admin_panel_settings</span>
              <div className="field-wrap">
                <label>Zona horaria</label>
                <select value={p.timezone ?? 'caracas'} onChange={e => updateField('timezone', e.target.value)}>
                  <option value="caracas">Caracas (UTC -4)</option>
                  <option value="bogota">Bogotá (UTC -5)</option>
                  <option value="mexico">Ciudad de México (UTC -6)</option>
                </select>
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">paid</span>
              <div className="field-wrap">
                <label>Moneda predeterminada</label>
                <select value={p.currency ?? 'USD'} onChange={e => updateField('currency', e.target.value)}>
                  <option value="USD">USD — Dólar americano</option>
                  <option value="VES">VES — Bolívar</option>
                  <option value="COP">COP — Peso colombiano</option>
                </select>
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">calendar_today</span>
              <div className="field-wrap">
                <label>Inicio de semana laboral</label>
                <select value={p.weekStartDay ?? 'lun'} onChange={e => updateField('weekStartDay', e.target.value)}>
                  <option value="lun">Lunes</option>
                  <option value="dom">Domingo</option>
                </select>
              </div>
            </div>
            <div className="perfil-field with-icon">
              <span className="material-symbols-outlined field-icon">payments</span>
              <div className="field-wrap">
                <label>Día de pago quincenal</label>
                <select value={p.payDay ?? '15'} onChange={e => updateField('payDay', e.target.value)}>
                  <option value="15">Día 15 y último</option>
                  <option value="30">Día 30 y 15</option>
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="perfil-actions">
          <button className="btn btn-primary" onClick={handleSave}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>save</span>
            Guardar cambios
          </button>
          <button className="btn btn-outline" onClick={handleCancel}>Cancelar</button>
          {saveMsg && <span className="status-badge success">{saveMsg}</span>}
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-card-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ color: '#f97316' }}>shield</span>
            Seguridad de la cuenta
          </h2>
        </div>
        <SecurityPanel />
      </div>
    </div>
  )
}

export default PerfilEmpresa
