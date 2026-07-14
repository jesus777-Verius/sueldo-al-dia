import jsPDF from 'jspdf'
import 'jspdf-autotable'

/**
 * Genera el encabezado común para todos los reportes PDF
 */
const addHeader = (doc, title) => {
  // Logo/Título principal
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(249, 115, 22) // Color naranja #f97316
  doc.text('Sueldo al Día', 14, 20)
  
  // Subtítulo del reporte
  doc.setFontSize(14)
  doc.setTextColor(68, 64, 60) // Color gris oscuro
  doc.text(title, 14, 30)
  
  // Fecha de generación
  doc.setFontSize(9)
  doc.setTextColor(120, 113, 108)
  const now = new Date()
  const dateStr = now.toLocaleDateString('es-VE', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
  doc.text(`Generado: ${dateStr}`, 14, 38)
  
  // Línea separadora
  doc.setDrawColor(254, 237, 213) // #ffedd5
  doc.setLineWidth(0.5)
  doc.line(14, 42, 196, 42)
  
  return 48 // Posición Y donde termina el encabezado
}

/**
 * Agrega el pie de página con número de página
 */
const addFooter = (doc) => {
  const pageCount = doc.internal.getNumberOfPages()
  
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(120, 113, 108)
    doc.text(
      `Página ${i} de ${pageCount}`,
      doc.internal.pageSize.width / 2,
      doc.internal.pageSize.height - 10,
      { align: 'center' }
    )
    
    // Línea superior del footer
    doc.setDrawColor(254, 237, 213)
    doc.setLineWidth(0.3)
    doc.line(14, doc.internal.pageSize.height - 15, 196, doc.internal.pageSize.height - 15)
  }
}

/**
 * Formatea un número como moneda
 */
const formatCurrency = (amount) => {
  return `$${Number(amount || 0).toLocaleString('es-VE', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  })}`
}

/**
 * Formatea una fecha
 */
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('es-VE', { 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit' 
  })
}

/**
 * Genera un reporte PDF de solicitudes
 * @param {Array} transactions - Lista de transacciones
 * @param {Object} filters - Filtros aplicados (para mostrar en el reporte)
 */
export const generateTransactionsReport = (transactions, filters = {}) => {
  const doc = new jsPDF()
  
  // Encabezado
  let yPos = addHeader(doc, 'Reporte de Solicitudes de Adelanto')
  
  // Información de filtros aplicados
  yPos += 5
  doc.setFontSize(9)
  doc.setTextColor(120, 113, 108)
  
  if (filters.search) {
    doc.text(`Búsqueda: ${filters.search}`, 14, yPos)
    yPos += 5
  }
  
  if (filters.status) {
    doc.text(`Estado: ${filters.status}`, 14, yPos)
    yPos += 5
  }
  
  // Estadísticas generales
  yPos += 3
  const total = transactions.length
  const totalAmount = transactions.reduce((sum, t) => sum + Number(t.amountRequested || 0), 0)
  const totalCommission = transactions.reduce((sum, t) => sum + Number(t.commission || 0), 0)
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(68, 64, 60)
  doc.text(`Total de solicitudes: ${total}`, 14, yPos)
  doc.text(`Monto total: ${formatCurrency(totalAmount)}`, 80, yPos)
  doc.text(`Comisión total: ${formatCurrency(totalCommission)}`, 140, yPos)
  
  yPos += 8
  
  // Tabla de transacciones
  const tableData = transactions.map(t => [
    formatDate(t.createdAt),
    t.Employee?.name || '-',
    t.Employee?.ci || '-',
    t.Employee?.Company?.name || '-',
    formatCurrency(t.amountRequested),
    formatCurrency(t.commission),
    t.paymentMethod || '-',
    t.status === 'pendiente' ? 'Pendiente' : 
    t.status === 'aprobada' ? 'Aprobada' : 
    t.status === 'rechazada' ? 'Rechazada' : 
    t.status || '-'
  ])
  
  doc.autoTable({
    startY: yPos,
    head: [['Fecha', 'Empleado', 'CI', 'Empresa', 'Monto', 'Comisión', 'Método', 'Estado']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [249, 115, 22], // Naranja #f97316
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 9
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [68, 64, 60]
    },
    alternateRowStyles: {
      fillColor: [255, 247, 237] // #fff7ed
    },
    margin: { left: 14, right: 14 },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 35 },
      2: { cellWidth: 20 },
      3: { cellWidth: 30 },
      4: { cellWidth: 22, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 20 },
      7: { cellWidth: 20 }
    }
  })
  
  // Footer
  addFooter(doc)
  
  // Descargar
  doc.save(`reporte-solicitudes-${Date.now()}.pdf`)
}

/**
 * Genera un reporte PDF de estadísticas del operador
 * @param {Object} stats - Objeto con estadísticas
 */
export const generateOperatorStatsReport = (stats) => {
  const doc = new jsPDF()
  
  // Encabezado
  let yPos = addHeader(doc, 'Reporte de Estadísticas - Operador')
  
  yPos += 10
  
  // Sección: Estadísticas Generales
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(249, 115, 22)
  doc.text('Estadísticas Generales', 14, yPos)
  yPos += 8
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(68, 64, 60)
  
  const generalStats = [
    ['Solicitudes pendientes:', stats.pendiente || 0],
    ['Solicitudes aprobadas:', stats.aprobada || 0],
    ['Solicitudes rechazadas:', stats.rechazada || 0],
    ['Total procesadas:', (stats.aprobada || 0) + (stats.rechazada || 0)],
    ['Tasa de aprobación:', `${stats.approvalRate || 0}%`]
  ]
  
  generalStats.forEach(([label, value]) => {
    doc.text(label, 14, yPos)
    doc.setFont('helvetica', 'bold')
    doc.text(String(value), 100, yPos)
    doc.setFont('helvetica', 'normal')
    yPos += 6
  })
  
  yPos += 5
  
  // Sección: Montos
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(249, 115, 22)
  doc.text('Montos', 14, yPos)
  yPos += 8
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(68, 64, 60)
  
  const amountStats = [
    ['Monto total pendiente:', formatCurrency(stats.totalPendiente || 0)],
    ['Monto total aprobado:', formatCurrency(stats.totalAprobado || 0)],
    ['Comisiones generadas:', formatCurrency(stats.totalComisiones || 0)],
    ['Monto promedio por solicitud:', formatCurrency(stats.averageAmount || 0)]
  ]
  
  amountStats.forEach(([label, value]) => {
    doc.text(label, 14, yPos)
    doc.setFont('helvetica', 'bold')
    doc.text(value, 100, yPos)
    doc.setFont('helvetica', 'normal')
    yPos += 6
  })
  
  // Footer
  addFooter(doc)
  
  // Descargar
  doc.save(`reporte-estadisticas-${Date.now()}.pdf`)
}

/**
 * Genera un reporte PDF de un empleado específico
 * @param {Object} employee - Datos del empleado
 * @param {Array} transactions - Historial de transacciones del empleado
 */
export const generateEmployeeReport = (employee, transactions) => {
  const doc = new jsPDF()
  
  // Encabezado
  let yPos = addHeader(doc, `Reporte de Empleado: ${employee.name}`)
  
  yPos += 10
  
  // Información del empleado
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(249, 115, 22)
  doc.text('Información Personal', 14, yPos)
  yPos += 8
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(68, 64, 60)
  
  const employeeInfo = [
    ['Nombre:', employee.name],
    ['Cédula:', employee.ci],
    ['Empresa:', employee.Company?.name || '-'],
    ['Departamento:', employee.Department?.name || '-'],
    ['Salario quincenal:', formatCurrency(employee.biweeklySalary)],
    ['Días trabajados:', employee.daysWorked || 0],
    ['Estado:', employee.status === 'activo' ? 'Activo' : 'Inactivo'],
    ['Fecha de ingreso:', formatDate(employee.hireDate)]
  ]
  
  employeeInfo.forEach(([label, value]) => {
    doc.text(label, 14, yPos)
    doc.setFont('helvetica', 'bold')
    doc.text(String(value), 80, yPos)
    doc.setFont('helvetica', 'normal')
    yPos += 6
  })
  
  yPos += 5
  
  // Estadísticas de adelantos
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(249, 115, 22)
  doc.text('Estadísticas de Adelantos', 14, yPos)
  yPos += 8
  
  const approved = transactions.filter(t => t.status === 'aprobada').length
  const rejected = transactions.filter(t => t.status === 'rechazada').length
  const approvalRate = transactions.length > 0 ? ((approved / transactions.length) * 100).toFixed(1) : 0
  const avgAmount = transactions.length > 0 
    ? transactions.reduce((sum, t) => sum + Number(t.amountRequested || 0), 0) / transactions.length 
    : 0
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(68, 64, 60)
  
  const statsInfo = [
    ['Total solicitados:', transactions.length],
    ['Aprobados:', approved],
    ['Rechazados:', rejected],
    ['Tasa de aprobación:', `${approvalRate}%`],
    ['Monto promedio:', formatCurrency(avgAmount)]
  ]
  
  statsInfo.forEach(([label, value]) => {
    doc.text(label, 14, yPos)
    doc.setFont('helvetica', 'bold')
    doc.text(String(value), 80, yPos)
    doc.setFont('helvetica', 'normal')
    yPos += 6
  })
  
  yPos += 8
  
  // Tabla de historial de transacciones
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(249, 115, 22)
  doc.text('Historial de Transacciones', 14, yPos)
  yPos += 6
  
  const tableData = transactions.map(t => [
    formatDate(t.createdAt),
    formatCurrency(t.amountRequested),
    formatCurrency(t.commission),
    t.paymentMethod || '-',
    t.status === 'pendiente' ? 'Pendiente' : 
    t.status === 'aprobada' ? 'Aprobada' : 
    t.status === 'rechazada' ? 'Rechazada' : 
    t.status || '-'
  ])
  
  doc.autoTable({
    startY: yPos,
    head: [['Fecha', 'Monto', 'Comisión', 'Método', 'Estado']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [249, 115, 22],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 9
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [68, 64, 60]
    },
    alternateRowStyles: {
      fillColor: [255, 247, 237]
    },
    margin: { left: 14, right: 14 },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 35, halign: 'right' },
      2: { cellWidth: 35, halign: 'right' },
      3: { cellWidth: 40 },
      4: { cellWidth: 30 }
    }
  })
  
  // Footer
  addFooter(doc)
  
  // Descargar
  doc.save(`reporte-empleado-${employee.ci}-${Date.now()}.pdf`)
}
