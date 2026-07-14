import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const ENTITIES = [
  { key: 'companies', label: 'Empresas', icon: 'business', description: 'Exportar todas las empresas registradas' },
  { key: 'employees', label: 'Empleados', icon: 'group', description: 'Exportar todos los empleados del sistema' },
  { key: 'users', label: 'Usuarios', icon: 'person', description: 'Exportar todos los usuarios de la plataforma' }
]

export default function AdminBulkExport() {
  const [entity, setEntity] = useState('companies')
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    loadPreview()
  }, [entity])

  async function loadPreview() {
    setLoading(true)
    setError(null)
    setPreview(null)
    try {
      const res = await api.get('/admin/export', { params: { entity } })
      const data = res.data
      setPreview({
        count: data?.count ?? (Array.isArray(data?.data) ? data.data.length : 0),
        lastExport: data?.lastExport || data?.last_export || null,
        sample: Array.isArray(data?.data) ? data.data.slice(0, 3) : [],
        fields: data?.fields || []
      })
    } catch (err) {
      setError('Error al cargar la vista previa')
    } finally {
      setLoading(false)
    }
  }

  async function handleExport() {
    setExporting(true)
    setError(null)
    try {
      const res = await api.get('/admin/export', { params: { entity } })
      const data = res.data?.data || res.data
      const jsonStr = JSON.stringify(data, null, 2)
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `export_${entity}_${new Date().toISOString().split('T')[0]}.json`
      a.click()
      URL.revokeObjectURL(url)
      setToast({ type: 'success', message: `Archivo ${entity}.json exportado correctamente` })
    } catch (err) {
      setError('Error al exportar los datos')
      setToast({ type: 'error', message: 'No se pudieron exportar los datos' })
    } finally {
      setExporting(false)
    }
  }

  const currentEntity = ENTITIES.find(e => e.key === entity)

  return (
    <div style={{ padding: '0 0 40px' }}>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>
            <span className="material-symbols-outlined" style={{ verticalAlign: 'middle', marginRight: 10, color: '#6366f1' }}>
              file_download
            </span>
            Importación y Exportación Masiva
          </h1>
          <p style={{ margin: '4px 0 0', color: '#94a3b8', fontSize: 14 }}>
            Exporta datos de la plataforma en formato JSON
          </p>
        </div>
      </div>

      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.1)',
          color: '#ef4444',
          padding: '0.75rem 1rem',
          borderRadius: 10,
          fontWeight: 600,
          fontSize: '0.88rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>error</span>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 28 }}>
        {ENTITIES.map(ent => {
          const isSelected = entity === ent.key
          return (
            <div
              key={ent.key}
              onClick={() => setEntity(ent.key)}
              style={{
                padding: '24px',
                borderRadius: 14,
                cursor: 'pointer',
                border: `2px solid ${isSelected ? '#6366f1' : 'rgba(100,116,139,0.15)'}`,
                background: isSelected ? 'rgba(99,102,241,0.08)' : 'rgba(30,41,59,0.6)',
                transition: 'all 0.2s ease',
                position: 'relative'
              }}
            >
              {isSelected && (
                <div style={{
                  position: 'absolute', top: 12, right: 12,
                  width: 24, height: 24, borderRadius: '50%',
                  background: '#6366f1',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: '#fff' }}>check</span>
                </div>
              )}
              <div style={{
                width: 48, height: 48, borderRadius: 12,
                background: isSelected ? 'rgba(99,102,241,0.2)' : 'rgba(100,116,139,0.12)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 14
              }}>
                <span className="material-symbols-outlined" style={{
                  fontSize: 26,
                  color: isSelected ? '#818cf8' : '#94a3b8'
                }}>{ent.icon}</span>
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: isSelected ? '#e2e8f0' : '#cbd5e1', marginBottom: 4 }}>
                {ent.label}
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                {ent.description}
              </div>
            </div>
          )
        })}
      </div>

      <div className="dash-card" style={{ borderRadius: 14, padding: '24px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 22, color: '#6366f1' }}>preview</span>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#e2e8f0' }}>Vista Previa</h3>
        </div>

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '24px 0', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ animation: 'spin 1s linear infinite', color: '#6366f1' }}>
              progress_activity
            </span>
            <span style={{ color: '#94a3b8', fontSize: 14 }}>Cargando vista previa...</span>
          </div>
        ) : preview ? (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 20 }}>
              <div style={{
                padding: '16px',
                borderRadius: 10,
                background: 'rgba(99,102,241,0.08)',
                border: '1px solid rgba(99,102,241,0.2)'
              }}>
                <div style={{ fontSize: 12, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                  Registros Totales
                </div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#818cf8' }}>
                  {preview.count.toLocaleString()}
                </div>
              </div>
              <div style={{
                padding: '16px',
                borderRadius: 10,
                background: 'rgba(100,116,139,0.08)',
                border: '1px solid rgba(100,116,139,0.2)'
              }}>
                <div style={{ fontSize: 12, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                  Entidad
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#6366f1' }}>{currentEntity?.icon}</span>
                  {currentEntity?.label}
                </div>
              </div>
              {preview.lastExport && (
                <div style={{
                  padding: '16px',
                  borderRadius: 10,
                  background: 'rgba(16,185,129,0.08)',
                  border: '1px solid rgba(16,185,129,0.2)'
                }}>
                  <div style={{ fontSize: 12, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                    Última Exportación
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#10b981' }}>
                    {new Date(preview.lastExport).toLocaleString('es-VE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              )}
            </div>

            {preview.sample.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>data_object</span>
                  Muestra de datos (primeros {preview.sample.length} registros)
                </div>
                <div style={{
                  background: 'rgba(15,23,42,0.8)',
                  borderRadius: 10,
                  padding: '16px',
                  overflow: 'auto',
                  maxHeight: 200,
                  border: '1px solid rgba(100,116,139,0.15)'
                }}>
                  <pre style={{
                    margin: 0,
                    fontSize: 12,
                    fontFamily: 'monospace',
                    color: '#cbd5e1',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all'
                  }}>
                    {JSON.stringify(preview.sample, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {preview.fields.length > 0 && (
              <div>
                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>list</span>
                  Campos incluidos
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {preview.fields.map((field, i) => (
                    <span key={i} style={{
                      padding: '4px 10px',
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 600,
                      background: 'rgba(99,102,241,0.12)',
                      color: '#818cf8',
                      border: '1px solid rgba(99,102,241,0.25)'
                    }}>
                      {field}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 36, opacity: 0.4 }}>info</span>
            <p style={{ marginTop: 8 }}>Selecciona una entidad para ver la vista previa</p>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <button className="btn btn-outline" onClick={loadPreview} disabled={loading}>
          <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>refresh</span>
          Actualizar vista previa
        </button>
        <button
          className="btn btn-primary"
          onClick={handleExport}
          disabled={exporting || loading || !preview || preview.count === 0}
          style={{ padding: '10px 28px', fontSize: 15, fontWeight: 700 }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 20, verticalAlign: 'middle', marginRight: 6 }}>
            {exporting ? 'hourglass_top' : 'download'}
          </span>
          {exporting ? 'Exportando...' : `Exportar ${currentEntity?.label} (${preview?.count?.toLocaleString() ?? 0})`}
        </button>
      </div>
    </div>
  )
}
