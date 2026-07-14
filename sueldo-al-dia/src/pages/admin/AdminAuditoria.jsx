import { useState, useEffect } from 'react'
import api from '../../services/api'

function AdminAuditoria() {
  const [logs, setLogs] = useState([])
  const [filter, setFilter] = useState('')
  const [range, setRange] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const params = {}
    if (range) params.days = range
    api.get('/admin/audit', { params })
      .then(res => setLogs(Array.isArray(res.data) ? res.data : []))
      .catch(err => setError(err.response?.data?.error || 'No se pudieron cargar los registros de auditoría'))
  }, [range])

  const handleExport = () => {
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const headers = [
      { key: 'date', label: 'Fecha / Hora' },
      { key: 'user', label: 'Usuario' },
      { key: 'role', label: 'Rol' },
      { key: 'action', label: 'Acción' },
      { key: 'detail', label: 'Detalle' },
      { key: 'ip', label: 'IP' },
    ]
    const csv = [headers.map(h => escape(h.label)).join(',')]
      .concat(filteredLogs.map(l => headers.map(h => escape(l[h.key])).join(',')))
      .join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'auditoria.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredLogs = logs.filter(l =>
    !filter || l.user?.toLowerCase().includes(filter.toLowerCase()) || l.action?.toLowerCase().includes(filter.toLowerCase()) || l.detail?.toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div>
      <div className="dash-page-header">
        <h1>Auditoría</h1>
        <p className="dash-page-sub">Registro de actividad de la plataforma</p>
      </div>

      {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{error}</div>}

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <button className="btn btn-primary" onClick={handleExport}>Exportar logs</button>
          <button className={`btn ${range === '' ? 'btn-primary active' : 'btn-outline'}`} onClick={() => setRange('')}>Hoy</button>
          <button className={`btn ${range === '7' ? 'btn-primary active' : 'btn-outline'}`} onClick={() => setRange('7')}>7 días</button>
          <button className={`btn ${range === '30' ? 'btn-primary active' : 'btn-outline'}`} onClick={() => setRange('30')}>30 días</button>
        </div>
        <div className="dash-search">
          <input type="text" placeholder="Filtrar actividad..." value={filter} onChange={e => setFilter(e.target.value)} />
        </div>
      </div>

      <div className="dash-card">
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr><th>Fecha / Hora</th><th>Usuario</th><th>Rol</th><th>Acción</th><th>Detalle</th><th>IP</th></tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', padding: 40, color: '#a8a29e' }}>No hay actividad registrada en este período</td></tr>
              ) : filteredLogs.map((l, i) => (
                <tr key={l.id || i}>
                  <td>{l.date}</td>
                  <td>{l.user}</td>
                  <td>{l.role}</td>
                  <td>{l.action}</td>
                  <td>{l.detail}</td>
                  <td>{l.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminAuditoria
