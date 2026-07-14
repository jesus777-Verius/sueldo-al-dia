import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

function formatCurrency(value) {
  const num = parseFloat(value)
  return isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`
}

function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => {
    const v = c == null ? '' : String(c)
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }).join(',')).join('\n')
  const blob = new Blob(['' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function ReporteNomina() {
  const { user } = useAuth()
  const companyId = user?.companyId
  const userRole = user?.role

  const [loading, setLoading] = useState(false)
  const [employees, setEmployees] = useState([])
  const [transactions, setTransactions] = useState([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reportGenerated, setReportGenerated] = useState(false)
  const [summary, setSummary] = useState({
    totalEmployees: 0,
    totalDeductions: 0,
    totalCommissions: 0,
    totalAmount: 0,
  })

  // Establecer fechas por defecto (quincena actual)
  useEffect(() => {
    const today = new Date()
    const day = today.getDate()
    const month = today.getMonth()
    const year = today.getFullYear()
    
    // Si es del 1-15, usar esa quincena, sino del 16 al fin de mes
    if (day <= 15) {
      setStartDate(`${year}-${String(month + 1).padStart(2, '0')}-01`)
      setEndDate(`${year}-${String(month + 1).padStart(2, '0')}-15`)
    } else {
      const lastDay = new Date(year, month + 1, 0).getDate()
      setStartDate(`${year}-${String(month + 1).padStart(2, '0')}-16`)
      setEndDate(`${year}-${String(month + 1).padStart(2, '0')}-${lastDay}`)
    }
  }, [])

  const handleGenerate = async () => {
    if (!companyId || !startDate || !endDate) return
    
    setLoading(true)
    setReportGenerated(false)
    
    try {
      // Obtener transacciones del período
      const txRes = await api.get(`/companies/${companyId}/transactions`)
      const allTx = Array.isArray(txRes.data) ? txRes.data : (txRes.data.data || [])
      
      // Filtrar solo las pagadas en el período
      const filtered = allTx.filter(tx => 
        tx.status === 'paid' && 
        tx.date >= startDate && 
        tx.date <= endDate
      )
      
      // Obtener empleados
      const empRes = await api.get(`/companies/${companyId}/employees`)
      const allEmp = Array.isArray(empRes.data) ? empRes.data : (empRes.data.data || empRes.data.employees || [])
      
      // Agrupar transacciones por empleado
      const deductionsByEmployee = {}
      filtered.forEach(tx => {
        const empId = tx.employeeId || tx.Employee?.id
        if (!deductionsByEmployee[empId]) {
          deductionsByEmployee[empId] = {
            transactions: [],
            totalAmount: 0,
            totalCommission: 0,
          }
        }
        deductionsByEmployee[empId].transactions.push(tx)
        deductionsByEmployee[empId].totalAmount += Number(tx.amountRequested || 0)
        deductionsByEmployee[empId].totalCommission += Number(tx.commission || 0)
      })
      
      // Crear lista de empleados con deducciones
      const employeesWithDeductions = allEmp
        .filter(emp => deductionsByEmployee[emp.id])
        .map(emp => {
          const deductions = deductionsByEmployee[emp.id]
          return {
            id: emp.id,
            name: emp.name,
            ci: emp.ci,
            department: emp.Department?.name || emp.dept || 'Sin departamento',
            salary: emp.salary,
            transactionCount: deductions.transactions.length,
            totalAmount: deductions.totalAmount,
            totalCommission: deductions.totalCommission,
            totalDeduction: deductions.totalAmount + deductions.totalCommission,
            transactions: deductions.transactions,
          }
        })
      
      setEmployees(employeesWithDeductions)
      setTransactions(filtered)
      
      // Calcular resumen
      const totalEmployees = employeesWithDeductions.length
      const totalDeductions = employeesWithDeductions.reduce((sum, emp) => sum + emp.totalAmount, 0)
      const totalCommissions = employeesWithDeductions.reduce((sum, emp) => sum + emp.totalCommission, 0)
      
      setSummary({
        totalEmployees,
        totalDeductions,
        totalCommissions,
        totalAmount: totalDeductions + totalCommissions,
      })
      
      setReportGenerated(true)
    } catch (err) {
      console.error('Error generando reporte:', err)
      alert('Error al generar el reporte: ' + (err.response?.data?.error || 'Error de conexión'))
    } finally {
      setLoading(false)
    }
  }

  const handleExportCSV = () => {
    const rows = [
      ['REPORTE DE DEDUCCIONES DE NÓMINA'],
      ['Período:', `${startDate} a ${endDate}`],
      ['Generado:', new Date().toLocaleString('es-VE')],
      [],
      ['Cédula', 'Nombre', 'Departamento', 'Salario Mensual', 'Adelantos', 'Comisiones', 'Total a Descontar'],
    ]
    
    employees.forEach(emp => {
      rows.push([
        emp.ci || '',
        emp.name,
        emp.department,
        emp.salary,
        emp.totalAmount.toFixed(2),
        emp.totalCommission.toFixed(2),
        emp.totalDeduction.toFixed(2),
      ])
    })
    
    rows.push([])
    rows.push(['RESUMEN'])
    rows.push(['Total empleados:', summary.totalEmployees])
    rows.push(['Total adelantos:', summary.totalDeductions.toFixed(2)])
    rows.push(['Total comisiones:', summary.totalCommissions.toFixed(2)])
    rows.push(['TOTAL A DESCONTAR:', summary.totalAmount.toFixed(2)])
    
    const filename = `deducciones_nomina_${startDate}_${endDate}.csv`
    downloadCSV(filename, rows)
  }

  const handleExportDetailed = () => {
    const rows = [
      ['REPORTE DETALLADO DE DEDUCCIONES'],
      ['Período:', `${startDate} a ${endDate}`],
      [],
      ['Cédula', 'Nombre', 'Departamento', 'Fecha', 'Referencia', 'Monto Adelanto', 'Comisión', 'Total'],
    ]
    
    employees.forEach(emp => {
      emp.transactions.forEach(tx => {
        rows.push([
          emp.ci || '',
          emp.name,
          emp.department,
          tx.date || '',
          tx.reference || tx.id?.slice(0, 12),
          Number(tx.amountRequested || 0).toFixed(2),
          Number(tx.commission || 0).toFixed(2),
          (Number(tx.amountRequested || 0) + Number(tx.commission || 0)).toFixed(2),
        ])
      })
    })
    
    rows.push([])
    rows.push(['TOTAL:', '', '', '', '', summary.totalDeductions.toFixed(2), summary.totalCommissions.toFixed(2), summary.totalAmount.toFixed(2)])
    
    const filename = `deducciones_detallado_${startDate}_${endDate}.csv`
    downloadCSV(filename, rows)
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Reporte de Deducciones para Nómina</h1>
          <p className="dash-page-sub">Genera el archivo de deducciones para integrar a tu sistema de nómina</p>
        </div>
        {userRole === 'empresa_admin' && (
          <div className="dash-header-actions">
            <span className="dash-badge" style={{ background: '#f97316', color: 'white', padding: '8px 16px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18, marginRight: 6 }}>admin_panel_settings</span>
              Administrador
            </span>
          </div>
        )}
      </div>

      {/* Configuración del reporte */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Configuración del período</h2>
          <span className="dash-card-badge">Paso 1</span>
        </div>
        
        <div style={{ 
          background: '#fff7ed', 
          border: '1.5px solid #ffedd5', 
          borderRadius: 12, 
          padding: 16,
          marginBottom: 20 
        }}>
          <p style={{ fontSize: '0.88rem', color: '#9a3412', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#f97316' }}>info</span>
            Este reporte consolida todos los adelantos pagados en el período seleccionado. Úsalo para descontar de la nómina final.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 16, alignItems: 'end' }}>
          <div className="auth-field">
            <label>Fecha inicio</label>
            <input 
              type="date" 
              value={startDate} 
              onChange={e => setStartDate(e.target.value)}
              style={{ 
                padding: '12px 16px', 
                border: '2px solid #fed7aa', 
                borderRadius: 10,
                fontSize: '0.9rem'
              }}
            />
          </div>
          
          <div className="auth-field">
            <label>Fecha fin</label>
            <input 
              type="date" 
              value={endDate} 
              onChange={e => setEndDate(e.target.value)}
              style={{ 
                padding: '12px 16px', 
                border: '2px solid #fed7aa', 
                borderRadius: 10,
                fontSize: '0.9rem'
              }}
            />
          </div>
          
          <button 
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={loading || !startDate || !endDate}
            style={{ marginBottom: 0 }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>analytics</span>
            {loading ? 'Generando...' : 'Generar reporte'}
          </button>
        </div>
      </div>

      {/* Resumen */}
      {reportGenerated && (
        <>
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            <div className="kpi-card">
              <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)' }}>
                <span className="material-symbols-outlined" style={{ color: '#2563eb' }}>group</span>
              </div>
              <div className="kpi-info">
                <span className="kpi-value">{summary.totalEmployees}</span>
                <span className="kpi-label">Empleados con deducciones</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
                <span className="material-symbols-outlined" style={{ color: '#f97316' }}>payments</span>
              </div>
              <div className="kpi-info">
                <span className="kpi-value">{formatCurrency(summary.totalDeductions)}</span>
                <span className="kpi-label">Total adelantos pagados</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
                <span className="material-symbols-outlined" style={{ color: '#d97706' }}>receipt_long</span>
              </div>
              <div className="kpi-info">
                <span className="kpi-value">{formatCurrency(summary.totalCommissions)}</span>
                <span className="kpi-label">Total comisiones</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
                <span className="material-symbols-outlined" style={{ color: '#10b981' }}>summarize</span>
              </div>
              <div className="kpi-info">
                <span className="kpi-value">{formatCurrency(summary.totalAmount)}</span>
                <span className="kpi-label">TOTAL A DESCONTAR</span>
              </div>
            </div>
          </div>

          {/* Tabla de deducciones */}
          <div className="dash-card">
            <div className="dash-card-header">
              <h2>Deducciones por empleado</h2>
              <div className="dash-header-right">
                <button 
                  className="btn btn-outline btn-sm"
                  onClick={handleExportDetailed}
                  style={{ marginRight: 8 }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>list_alt</span>
                  Detallado
                </button>
                <button 
                  className="btn btn-primary btn-sm"
                  onClick={handleExportCSV}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>download</span>
                  Exportar CSV
                </button>
              </div>
            </div>

            <div className="dash-table-wrapper">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Cédula</th>
                    <th>Nombre</th>
                    <th>Departamento</th>
                    <th>Salario</th>
                    <th>Adelantos</th>
                    <th>Comisiones</th>
                    <th>Total a descontar</th>
                    <th>Transacciones</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 48, display: 'block', marginBottom: 12 }}>inbox</span>
                        No hay deducciones en el período seleccionado
                      </td>
                    </tr>
                  ) : (
                    employees.map(emp => (
                      <tr key={emp.id}>
                        <td>{emp.ci || '—'}</td>
                        <td>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{emp.name}</div>
                        </td>
                        <td>
                          <span className="dept-badge">{emp.department}</span>
                        </td>
                        <td className="td-monto">{formatCurrency(emp.salary)}</td>
                        <td className="td-monto" style={{ color: '#f97316', fontWeight: 700 }}>
                          {formatCurrency(emp.totalAmount)}
                        </td>
                        <td style={{ color: '#9a3412', fontSize: '0.9rem' }}>
                          {formatCurrency(emp.totalCommission)}
                        </td>
                        <td className="td-monto" style={{ fontWeight: 800, fontSize: '1.05rem', color: '#10b981' }}>
                          {formatCurrency(emp.totalDeduction)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="status-badge" style={{ background: '#eff6ff', color: '#2563eb', border: '1px solid #dbeafe' }}>
                            {emp.transactionCount} {emp.transactionCount === 1 ? 'adelanto' : 'adelantos'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {employees.length > 0 && (
                  <tfoot>
                    <tr style={{ background: '#fff7ed', fontWeight: 700 }}>
                      <td colSpan="4" style={{ textAlign: 'right', padding: '16px' }}>TOTAL:</td>
                      <td className="td-monto" style={{ color: '#f97316' }}>{formatCurrency(summary.totalDeductions)}</td>
                      <td style={{ color: '#9a3412' }}>{formatCurrency(summary.totalCommissions)}</td>
                      <td className="td-monto" style={{ fontSize: '1.1rem', color: '#10b981' }}>{formatCurrency(summary.totalAmount)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Instrucciones */}
          <div className="dash-card" style={{ background: 'linear-gradient(135deg, #fff7ed, #ffedd5)' }}>
            <div className="dash-card-header">
              <h2 style={{ color: '#431407' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 24, marginRight: 8, verticalAlign: 'middle', color: '#f97316' }}>
                  help
                </span>
                Cómo usar este reporte
              </h2>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div style={{ background: 'white', borderRadius: 12, padding: 20, border: '1.5px solid #fed7aa' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#431407', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#f97316' }}>download</span>
                  Paso 1: Exportar
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#9a3412', lineHeight: 1.6, margin: 0 }}>
                  Haz clic en <strong>"Exportar CSV"</strong> para descargar el archivo con las deducciones. 
                  El formato es compatible con Excel y sistemas de nómina estándar.
                </p>
              </div>

              <div style={{ background: 'white', borderRadius: 12, padding: 20, border: '1.5px solid #fed7aa' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#431407', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#f97316' }}>upload_file</span>
                  Paso 2: Importar a tu sistema
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#9a3412', lineHeight: 1.6, margin: 0 }}>
                  Abre el archivo CSV en tu sistema de nómina e importa las deducciones. 
                  Verifica que los montos coincidan antes de procesar la nómina final.
                </p>
              </div>

              <div style={{ background: 'white', borderRadius: 12, padding: 20, border: '1.5px solid #fed7aa' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#431407', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#f97316' }}>calculate</span>
                  Paso 3: Aplicar descuentos
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#9a3412', lineHeight: 1.6, margin: 0 }}>
                  Resta el <strong>"Total a descontar"</strong> del sueldo neto de cada empleado. 
                  Recuerda incluir tanto el adelanto como la comisión del servicio.
                </p>
              </div>

              <div style={{ background: 'white', borderRadius: 12, padding: 20, border: '1.5px solid #fed7aa' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#431407', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#f97316' }}>check_circle</span>
                  Paso 4: Conciliar
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#9a3412', lineHeight: 1.6, margin: 0 }}>
                  Una vez procesada la nómina, marca las transacciones como conciliadas en el sistema. 
                  Esto liberará el monto del fondo de garantía.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default ReporteNomina
