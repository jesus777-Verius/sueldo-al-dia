import { useState, useEffect } from 'react'
import api from '../../services/api'
import Toast from '../../components/Toast'

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function AdminQuincenas() {
  const [quincenas, setQuincenas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toast, setToast] = useState(null)

  const fetchQuincenas = async () => {
    try {
      setLoading(true)
      setError(null)
      const { data } = await api.get('/admin/fortnight')
      setQuincenas(Array.isArray(data) ? data : data.quincenas || data.fortnight || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cargar quincenas')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQuincenas()
  }, [])

  const totalTransacciones = quincenas.reduce((acc, q) => acc + Number(q.transacciones || q.totalTransacciones || 0), 0)
  const totalVolumen = quincenas.reduce((acc, q) => acc + Number(q.volumenTotal || q.volumen || 0), 0)
  const totalComisiones = quincenas.reduce((acc, q) => acc + Number(q.comisiones || q.totalComisiones || 0), 0)

  return (
    <div>
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="dash-page-header">
        <div>
          <h1>Gestión de Quincenas Global</h1>
          <p style={{ color: '#6b7280', margin: 0 }}>Resumen de liquidaciones por empresa en todas las quincenas</p>
        </div>
        <button className="btn btn-outline" onClick={fetchQuincenas} disabled={loading}>
          <span className="material-symbols-outlined" style={{ fontSize: 18, verticalAlign: 'middle', marginRight: 4 }}>refresh</span>
          Actualizar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="dash-card" style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#6366f1' }}>receipt_long</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4 }}>{totalTransacciones.toLocaleString('es-PE')}</div>
          <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Total Transacciones</div>
        </div>
        <div className="dash-card" style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#0891b2' }}>payments</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4, color: '#0891b2' }}>{fmtMoney(totalVolumen)}</div>
          <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Volumen Total</div>
        </div>
        <div className="dash-card" style={{ textAlign: 'center' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 28, color: '#16a34a' }}>account_balance</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4, color: '#16a34a' }}>{fmtMoney(totalComisiones)}</div>
          <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Comisiones Totales</div>
        </div>
      </div>

      {loading ? (
        <div className="dash-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: '#6366f1', animation: 'spin 1s linear infinite' }}>progress_activity</span>
          <p style={{ color: '#6b7280', marginTop: '0.75rem' }}>Cargando quincenas...</p>
        </div>
      ) : error ? (
        <div className="dash-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: '#dc2626' }}>error</span>
          <p style={{ color: '#dc2626', marginTop: '0.75rem' }}>{error}</p>
          <button className="btn btn-primary" onClick={fetchQuincenas} style={{ marginTop: '0.75rem' }}>
            Reintentar
          </button>
        </div>
      ) : quincenas.length === 0 ? (
        <div className="dash-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: '#9ca3af' }}>inbox</span>
          <p style={{ color: '#9ca3af', marginTop: '0.75rem' }}>No hay datos de quincenas disponibles</p>
        </div>
      ) : (
        <div className="dash-card">
          <div className="dash-table-wrapper">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th style={{ textAlign: 'right' }}>Transacciones</th>
                  <th style={{ textAlign: 'right' }}>Volumen Total</th>
                  <th style={{ textAlign: 'right' }}>Comisiones</th>
                </tr>
              </thead>
              <tbody>
                {quincenas.map((q, i) => {
                  const id = q.id || q._id || i
                  return (
                    <tr key={id}>
                      <td style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#6366f1' }}>business</span>
                        {q.empresaNombre || q.empresa?.nombre || q.companyName || '—'}
                      </td>
                      <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        {Number(q.transacciones || q.totalTransacciones || 0).toLocaleString('es-PE')}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                        {fmtMoney(q.volumenTotal || q.volumen)}
                      </td>
                      <td style={{ textAlign: 'right', color: '#16a34a', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
                        {fmtMoney(q.comisiones || q.totalComisiones)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 700, borderTop: '2px solid #e5e7eb' }}>
                  <td style={{ paddingTop: '0.75rem' }}>Totales</td>
                  <td style={{ textAlign: 'right', paddingTop: '0.75rem', fontVariantNumeric: 'tabular-nums' }}>
                    {totalTransacciones.toLocaleString('es-PE')}
                  </td>
                  <td style={{ textAlign: 'right', paddingTop: '0.75rem', fontVariantNumeric: 'tabular-nums' }}>
                    {fmtMoney(totalVolumen)}
                  </td>
                  <td style={{ textAlign: 'right', paddingTop: '0.75rem', color: '#16a34a', fontVariantNumeric: 'tabular-nums' }}>
                    {fmtMoney(totalComisiones)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
