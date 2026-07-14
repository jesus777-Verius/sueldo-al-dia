import { useState, useEffect } from 'react'
import api from '../../services/api'
import ConfirmDialog from '../../components/ConfirmDialog'
import RejectDialog from '../../components/RejectDialog'
import PaymentDataSection from '../../components/PaymentDataSection'
import EmployeeDetailModal from '../../components/EmployeeDetailModal'
import AdvancedFilters from '../../components/AdvancedFilters'
import Pagination from '../../components/Pagination'
import { generateTransactionsReport } from '../../utils/pdfGenerator'

const errorBanner = { background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }
const successBanner = { background: '#f0fdf4', color: '#16a34a', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }

function OperadorSolicitudes() {
  const [transactions, setTransactions] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  
  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(25)
  
  // Estados para filtros avanzados
  const [advancedFilters, setAdvancedFilters] = useState({
    name: '',
    ci: '',
    company: '',
    status: '',
    paymentMethod: '',
    minAmount: '',
    maxAmount: '',
    dateFrom: '',
    dateTo: ''
  })
  
  // Estados para el modal de confirmación
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    type: 'pay', // 'pay', 'reject', 'payMultiple'
    transaction: null,
    loading: false
  })
  
  // Estado para el modal de detalles del empleado
  const [employeeDetailModal, setEmployeeDetailModal] = useState({
    isOpen: false,
    employeeId: null,
    employeeName: null
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get('/transactions/pending')
        const data = Array.isArray(res.data) ? res.data : (res.data?.data || [])
        setTransactions(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudieron cargar las solicitudes')
      }
    }
    fetchData()
  }, [])

  // Abre el modal de confirmación para pagar
  const handlePay = (transaction) => {
    setConfirmDialog({
      isOpen: true,
      type: 'pay',
      transaction,
      loading: false
    })
  }

  // Abre el modal de confirmación para rechazar
  const handleReject = (transaction) => {
    setConfirmDialog({
      isOpen: true,
      type: 'reject',
      transaction,
      loading: false
    })
  }

  // Abre el modal de confirmación para pago masivo
  const handlePaySelected = () => {
    if (selectedIds.length === 0) return
    setConfirmDialog({
      isOpen: true,
      type: 'payMultiple',
      transaction: null,
      loading: false
    })
  }

  // Confirma el pago individual
  const confirmPay = async () => {
    setConfirmDialog(prev => ({ ...prev, loading: true }))
    setError('')
    setFeedback('')
    
    try {
      await api.patch(`/transactions/${confirmDialog.transaction.id}/pay`)
      setTransactions(prev => prev.filter(t => t.id !== confirmDialog.transaction.id))
      setFeedback('Adelanto pagado correctamente')
      setConfirmDialog({ isOpen: false, type: 'pay', transaction: null, loading: false })
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo procesar el pago')
      setConfirmDialog(prev => ({ ...prev, loading: false }))
    }
  }

  // Confirma el rechazo (recibe el motivo desde RejectDialog)
  const confirmReject = async (rejectionReason) => {
    setConfirmDialog(prev => ({ ...prev, loading: true }))
    setError('')
    setFeedback('')
    
    try {
      await api.patch(`/transactions/${confirmDialog.transaction.id}/reject`, {
        rejectionReason
      })
      setTransactions(prev => prev.filter(t => t.id !== confirmDialog.transaction.id))
      setFeedback('Solicitud rechazada correctamente')
      setConfirmDialog({ isOpen: false, type: 'reject', transaction: null, loading: false })
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo rechazar la solicitud')
      setConfirmDialog(prev => ({ ...prev, loading: false }))
    }
  }

  // Confirma el pago masivo
  const confirmPayMultiple = async () => {
    setConfirmDialog(prev => ({ ...prev, loading: true }))
    setError('')
    setFeedback('')
    
    const results = await Promise.allSettled(selectedIds.map(id => api.patch(`/transactions/${id}/pay`)))
    const okIds = selectedIds.filter((id, i) => results[i].status === 'fulfilled')
    const failed = results.filter(r => r.status === 'rejected')
    
    setTransactions(prev => prev.filter(t => !okIds.includes(t.id)))
    setSelectedIds([])
    setConfirmDialog({ isOpen: false, type: 'payMultiple', transaction: null, loading: false })
    
    if (okIds.length > 0) setFeedback(`${okIds.length} adelanto(s) pagado(s) correctamente`)
    if (failed.length > 0) {
      const msg = failed[0].reason?.response?.data?.error || 'algunas solicitudes fallaron'
      setError(`${failed.length} pago(s) no procesados: ${msg}`)
    }
  }

  // Cierra el modal
  const closeConfirmDialog = () => {
    if (!confirmDialog.loading) {
      setConfirmDialog({ isOpen: false, type: 'pay', transaction: null, loading: false })
    }
  }
  
  // Abre el modal de detalles del empleado
  const handleViewEmployee = (transaction) => {
    setEmployeeDetailModal({
      isOpen: true,
      employeeId: transaction.employeeId,
      employeeName: transaction.Employee?.name || transaction.employee?.name
    })
  }
  
  // Cierra el modal de detalles del empleado
  const closeEmployeeDetailModal = () => {
    setEmployeeDetailModal({
      isOpen: false,
      employeeId: null,
      employeeName: null
    })
  }

  const handleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const handleSelectAll = () => {
    if (selectedIds.length === paginatedItems.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(paginatedItems.map(t => t.id))
    }
  }

  // Función de filtrado con filtros avanzados
  const filtered = transactions.filter(t => {
    // Búsqueda rápida (barra de búsqueda)
    if (search) {
      const q = search.toLowerCase()
      const name = (t.Employee?.name || t.employee?.name || '').toLowerCase()
      const cedula = (t.Employee?.ci || t.employee?.ci || '').toLowerCase()
      if (!name.includes(q) && !cedula.includes(q)) return false
    }
    
    // Filtro por nombre
    if (advancedFilters.name) {
      const name = (t.Employee?.name || t.employee?.name || '').toLowerCase()
      if (!name.includes(advancedFilters.name.toLowerCase())) return false
    }
    
    // Filtro por cédula
    if (advancedFilters.ci) {
      const ci = (t.Employee?.ci || t.employee?.ci || '').toLowerCase()
      if (!ci.includes(advancedFilters.ci.toLowerCase())) return false
    }
    
    // Filtro por empresa
    if (advancedFilters.company) {
      const company = (t.Company?.commercialName || t.Company?.businessName || '').toLowerCase()
      if (!company.includes(advancedFilters.company.toLowerCase())) return false
    }
    
    // Filtro por estado
    if (advancedFilters.status) {
      if (t.status !== advancedFilters.status) return false
    }
    
    // Filtro por método de pago
    if (advancedFilters.paymentMethod) {
      if (t.method !== advancedFilters.paymentMethod) return false
    }
    
    // Filtro por monto mínimo
    if (advancedFilters.minAmount) {
      const amount = Number(t.amountRequested || 0)
      if (amount < Number(advancedFilters.minAmount)) return false
    }
    
    // Filtro por monto máximo
    if (advancedFilters.maxAmount) {
      const amount = Number(t.amountRequested || 0)
      if (amount > Number(advancedFilters.maxAmount)) return false
    }
    
    // Filtro por fecha desde
    if (advancedFilters.dateFrom) {
      const transactionDate = new Date(t.createdAt)
      const filterDate = new Date(advancedFilters.dateFrom)
      if (transactionDate < filterDate) return false
    }
    
    // Filtro por fecha hasta
    if (advancedFilters.dateTo) {
      const transactionDate = new Date(t.createdAt)
      const filterDate = new Date(advancedFilters.dateTo)
      filterDate.setHours(23, 59, 59, 999) // Incluir todo el día
      if (transactionDate > filterDate) return false
    }
    
    return true
  })
  
  // Aplicar paginación
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedItems = filtered.slice(startIndex, endIndex)
  
  // Genera el reporte PDF de las solicitudes filtradas (sin paginar)
  const handleExportPDF = () => {
    generateTransactionsReport(filtered, { search, ...advancedFilters })
  }
  
  // Maneja cambios en filtros avanzados
  const handleFilterChange = (newFilters) => {
    setAdvancedFilters(newFilters)
    setCurrentPage(1) // Resetear a página 1 cuando cambian los filtros
  }
  
  // Limpia todos los filtros
  const handleClearFilters = () => {
    setAdvancedFilters({
      name: '',
      ci: '',
      company: '',
      status: '',
      paymentMethod: '',
      minAmount: '',
      maxAmount: '',
      dateFrom: '',
      dateTo: ''
    })
    setCurrentPage(1)
  }
  
  // Maneja cambio de página
  const handlePageChange = (newPage) => {
    setCurrentPage(newPage)
    setSelectedIds([]) // Limpiar selección al cambiar de página
  }
  
  // Maneja cambio de items por página
  const handleItemsPerPageChange = (newLimit) => {
    setItemsPerPage(newLimit)
    setCurrentPage(1) // Resetear a página 1
    setSelectedIds([]) // Limpiar selección
  }

  return (
    <div>
      <div className="dash-page-header">
        <h1>Solicitudes de Adelanto</h1>
        <p className="dash-page-sub">Todas las solicitudes pendientes de pago</p>
      </div>

      {error && <div style={errorBanner}>{error}</div>}
      {feedback && <div style={successBanner}>{feedback}</div>}

      {/* Filtros avanzados */}
      <AdvancedFilters
        filters={advancedFilters}
        onFilterChange={handleFilterChange}
        onClear={handleClearFilters}
      />

      <div className="dash-toolbar">
        <div className="dash-toolbar-left">
          <button className="btn btn-primary" onClick={handlePaySelected} disabled={selectedIds.length === 0}>
            Pagar seleccionadas ({selectedIds.length})
          </button>
          <button className="btn btn-outline" onClick={handleExportPDF} disabled={filtered.length === 0}>
            <span className="material-symbols-outlined" style={{ fontSize: '1.1rem', marginRight: '0.25rem' }}>picture_as_pdf</span>
            Exportar PDF
          </button>
        </div>
        <div className="dash-search">
          <input type="text" placeholder="Búsqueda rápida: empleado, cédula..." value={search} onChange={e => { setSearch(e.target.value); setCurrentPage(1); }} />
        </div>
      </div>

      <div className="dash-card" style={{ borderRadius: paginatedItems.length > 0 ? '14px 14px 0 0' : '14px' }}>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th><input type="checkbox" onChange={handleSelectAll} checked={selectedIds.length === paginatedItems.length && paginatedItems.length > 0} /></th>
                <th>Empleado</th>
                <th>Cédula</th>
                <th>Empresa</th>
                <th>Monto solicitado</th>
                <th>Comisión</th>
                <th>Monto enviado</th>
                <th>Método</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
                    {transactions.length === 0 ? 'No hay solicitudes pendientes' : 'No se encontraron resultados con los filtros aplicados'}
                  </td>
                </tr>
              ) : paginatedItems.map((t, i) => (
                <tr key={t.id || i}>
                  <td><input type="checkbox" checked={selectedIds.includes(t.id)} onChange={() => handleSelect(t.id)} /></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="emp-name">{t.Employee?.name || t.employee?.name || '—'}</span>
                      <button 
                        className="btn btn-sm btn-outline" 
                        onClick={() => handleViewEmployee(t)}
                        title="Ver detalles del empleado"
                        style={{ padding: '0.25rem 0.5rem', minWidth: 'auto' }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>visibility</span>
                      </button>
                    </div>
                  </td>
                  <td>{t.Employee?.ci || t.employee?.ci || '—'}</td>
                  <td>{t.Company?.commercialName || t.Company?.businessName || '—'}</td>
                  <td><strong>${Number(t.amountRequested || 0).toFixed(2)}</strong></td>
                  <td>${Number(t.commission || 0).toFixed(2)}</td>
                  <td>${Number(t.amountSent || 0).toFixed(2)}</td>
                  <td>{t.method || '—'}</td>
                  <td style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button 
                      className="btn btn-sm btn-primary" 
                      onClick={() => handlePay(t)}
                      disabled={t.paymentDataComplete === false}
                      title={!t.hasPaymentMethod ? 'El empleado no tiene método de pago configurado' : t.paymentDataComplete === false ? 'Faltan datos bancarios del empleado' : 'Aprobar y pagar'}
                    >
                      Pagar
                    </button>
                    <button className="btn btn-sm btn-outline" style={{ color: '#dc2626', borderColor: '#dc2626' }} onClick={() => handleReject(t)}>Rechazar</button>
                    {t.paymentDataComplete === false && (
                      <span className="material-symbols-outlined" style={{ color: '#f59e0b', fontSize: '1.3rem' }} title="Datos bancarios incompletos">
                        warning
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paginación */}
      {paginatedItems.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
        />
      )}

      {/* Modal de confirmación para pago individual */}
      {confirmDialog.type === 'pay' && confirmDialog.transaction && (
        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          onClose={closeConfirmDialog}
          onConfirm={confirmPay}
          type="warning"
          title="Confirmar pago de adelanto"
          message="¿Estás seguro de que deseas aprobar y procesar este adelanto salarial?"
          confirmText="Sí, pagar ahora"
          cancelText="Cancelar"
          loading={confirmDialog.loading}
          details={
            <>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Empleado:</span>
                <span className="confirm-dialog-details-value">
                  {confirmDialog.transaction.Employee?.name || confirmDialog.transaction.employee?.name || '—'}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Cédula:</span>
                <span className="confirm-dialog-details-value">
                  {confirmDialog.transaction.Employee?.ci || confirmDialog.transaction.employee?.ci || '—'}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Empresa:</span>
                <span className="confirm-dialog-details-value">
                  {confirmDialog.transaction.Company?.commercialName || confirmDialog.transaction.Company?.businessName || '—'}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Monto solicitado:</span>
                <span className="confirm-dialog-details-value" style={{ color: '#f97316' }}>
                  ${Number(confirmDialog.transaction.amountRequested || 0).toFixed(2)}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Comisión:</span>
                <span className="confirm-dialog-details-value">
                  ${Number(confirmDialog.transaction.commission || 0).toFixed(2)}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Monto a enviar:</span>
                <span className="confirm-dialog-details-value" style={{ color: '#16a34a', fontWeight: 700 }}>
                  ${Number(confirmDialog.transaction.amountSent || 0).toFixed(2)}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Método de pago:</span>
                <span className="confirm-dialog-details-value">
                  {confirmDialog.transaction.method || '—'}
                </span>
              </div>
              
              <PaymentDataSection employee={confirmDialog.transaction.Employee} />
            </>
          }
        />
      )}

      {/* Modal de confirmación para rechazo con textarea */}
      <RejectDialog
        isOpen={confirmDialog.isOpen && confirmDialog.type === 'reject'}
        onClose={closeConfirmDialog}
        onConfirm={confirmReject}
        transaction={confirmDialog.transaction}
        loading={confirmDialog.loading}
      />

      {/* Modal de confirmación para pago masivo */}
      {confirmDialog.type === 'payMultiple' && (
        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          onClose={closeConfirmDialog}
          onConfirm={confirmPayMultiple}
          type="warning"
          title="Confirmar pago masivo"
          message={`¿Estás seguro de que deseas procesar ${selectedIds.length} adelanto(s) seleccionado(s)?`}
          confirmText="Sí, pagar todos"
          cancelText="Cancelar"
          loading={confirmDialog.loading}
          details={
            <>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Total de solicitudes:</span>
                <span className="confirm-dialog-details-value" style={{ color: '#f97316', fontWeight: 700 }}>
                  {selectedIds.length}
                </span>
              </div>
              <div className="confirm-dialog-details-row">
                <span className="confirm-dialog-details-label">Monto total estimado:</span>
                <span className="confirm-dialog-details-value" style={{ color: '#16a34a', fontWeight: 700 }}>
                  ${transactions
                    .filter(t => selectedIds.includes(t.id))
                    .reduce((sum, t) => sum + Number(t.amountSent || 0), 0)
                    .toFixed(2)}
                </span>
              </div>
            </>
          }
        />
      )}
      
      {/* Modal de detalles del empleado */}
      <EmployeeDetailModal
        isOpen={employeeDetailModal.isOpen}
        onClose={closeEmployeeDetailModal}
        employeeId={employeeDetailModal.employeeId}
        employeeName={employeeDetailModal.employeeName}
      />
    </div>
  )
}

export default OperadorSolicitudes
