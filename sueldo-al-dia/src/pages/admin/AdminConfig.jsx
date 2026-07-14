import { useState, useEffect } from 'react'
import api from '../../services/api'
import SecurityPanel from '../../components/SecurityPanel'

const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }

function AdminConfig() {
  const [config, setConfig] = useState({
    commissionPct: 1,
    commissionFlat: 1.5,
    globalLimitPct: 40,
    maxTransactionAmount: 5000,
    minTransactionAmount: 1,
    platformStatus: 'operativa',
    processingMode: 'automatico',
    notifyCompanies: true,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/admin/config')
      .then(res => {
        const c = res.data || {}
        setConfig({
          commissionPct: Number(c.commissionPct ?? 1),
          commissionFlat: Number(c.commissionFlat ?? 1.5),
          globalLimitPct: Number(c.globalLimitPct ?? 40),
          maxTransactionAmount: Number(c.maxTransactionAmount ?? 5000),
          minTransactionAmount: Number(c.minTransactionAmount ?? 1),
          platformStatus: c.platformStatus || 'operativa',
          processingMode: c.processingMode || 'automatico',
          notifyCompanies: c.notifyCompanies !== false,
        })
      })
      .catch(err => setError(err.response?.data?.error || 'No se pudo cargar la configuración'))
      .finally(() => setLoading(false))
  }, [])

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'number' ? Number(e.target.value) : e.target.value
    setConfig(prev => ({ ...prev, [field]: value }))
  }

  const handleSave = () => {
    setError('')
    setSaving(true)
    api.put('/admin/config', config)
      .then(() => {
        setSaved(true)
        setTimeout(() => setSaved(false), 2500)
      })
      .catch(err => setError(err.response?.data?.error || 'No se pudo guardar la configuración'))
      .finally(() => setSaving(false))
  }

  return (
    <div>
      <div className="dash-page-header">
        <h1>Configuración Global</h1>
        <p className="dash-page-sub">Parámetros generales de la plataforma</p>
      </div>

      {error && <div style={errorBanner}>{error}</div>}

      <div className="dash-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="material-symbols-outlined" style={{ color: '#f97316' }}>payments</span>
          Parámetros de comisiones
        </h2>
        {loading ? (
          <p style={{ color: '#9a3412' }}>Cargando configuración...</p>
        ) : (
        <div className="pref-grid">
          <div className="pref-item">
            <label>Comisión fija por transacción ($)</label>
            <input type="number" min={0} step={0.1} value={config.commissionFlat} onChange={handleChange('commissionFlat')} />
          </div>
          <div className="pref-item">
            <label>Comisión porcentual (%)</label>
            <input type="number" min={0} step={0.1} value={config.commissionPct} onChange={handleChange('commissionPct')} />
          </div>
          <div className="pref-item">
            <label>Límite global de retiro (%)</label>
            <select value={String(config.globalLimitPct)} onChange={(e) => setConfig(p => ({ ...p, globalLimitPct: Number(e.target.value) }))}>
              <option value="30">Máximo 30%</option>
              <option value="40">Máximo 40%</option>
              <option value="50">Máximo 50%</option>
            </select>
          </div>
          <div className="pref-item">
            <label>Monto máximo por transacción ($)</label>
            <input type="number" min={50} value={config.maxTransactionAmount} onChange={handleChange('maxTransactionAmount')} />
          </div>
          <div className="pref-item">
            <label>Monto mínimo por transacción ($)</label>
            <input type="number" min={1} value={config.minTransactionAmount} onChange={handleChange('minTransactionAmount')} />
          </div>
        </div>
        )}
      </div>

      <div className="dash-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="material-symbols-outlined" style={{ color: '#f97316' }}>settings</span>
          Mantenimiento de plataforma
        </h2>
        <div className="pref-grid">
          <div className="pref-item">
            <label>Estado de la plataforma</label>
            <select value={config.platformStatus} onChange={handleChange('platformStatus')}>
              <option value="operativa">Operativa</option>
              <option value="mantenimiento">En mantenimiento</option>
              <option value="pausada">Pausada</option>
            </select>
          </div>
          <div className="pref-item">
            <label>Modo de procesamiento</label>
            <select value={config.processingMode} onChange={handleChange('processingMode')}>
              <option value="automatico">Automático</option>
              <option value="manual">Manual (solo operador)</option>
            </select>
          </div>
          <div className="pref-item">
            <label>Notificar a empresas</label>
            <select value={config.notifyCompanies ? 'si' : 'no'} onChange={(e) => setConfig(p => ({ ...p, notifyCompanies: e.target.value === 'si' }))}>
              <option value="si">Sí</option>
              <option value="no">No</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || loading}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>save</span>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
          {saved && <span className="status-badge success">Guardado</span>}
        </div>
      </div>

      <div className="dash-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="material-symbols-outlined" style={{ color: '#f97316' }}>shield</span>
          Seguridad de mi cuenta
        </h2>
        <SecurityPanel />
      </div>
    </div>
  )
}

export default AdminConfig
