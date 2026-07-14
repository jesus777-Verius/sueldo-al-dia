import { useState, useEffect } from 'react'
import './ConfirmDialog.css'

function RejectDialog({ 
  isOpen, 
  onClose, 
  onConfirm, 
  transaction,
  loading = false
}) {
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectionError, setRejectionError] = useState('')

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      setRejectionReason('')
      setRejectionError('')
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen || !transaction) return null

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !loading) {
      onClose()
    }
  }

  const handleConfirm = () => {
    // Validar el motivo de rechazo
    if (!rejectionReason.trim()) {
      setRejectionError('Debe proporcionar un motivo de rechazo')
      return
    }
    
    if (rejectionReason.trim().length < 10) {
      setRejectionError('El motivo debe tener al menos 10 caracteres')
      return
    }
    
    onConfirm(rejectionReason.trim())
  }

  return (
    <div className="confirm-dialog-overlay" onClick={handleBackdropClick}>
      <div className="confirm-dialog">
        <div className="confirm-dialog-icon" style={{ color: '#dc2626' }}>
          <span className="material-symbols-outlined">error</span>
        </div>
        
        <div className="confirm-dialog-content">
          <h2 className="confirm-dialog-title">Confirmar rechazo</h2>
          <p className="confirm-dialog-message">
            ¿Estás seguro de que deseas rechazar esta solicitud? Debes proporcionar un motivo.
          </p>
          
          <div style={{ marginTop: '1rem' }}>
            <textarea
              className={`confirm-dialog-textarea ${rejectionError ? 'error' : ''}`}
              placeholder="Escribe el motivo del rechazo (mínimo 10 caracteres)..."
              value={rejectionReason}
              onChange={(e) => {
                setRejectionReason(e.target.value)
                setRejectionError('')
              }}
              disabled={loading}
              rows={4}
              autoFocus
            />
            <div className={`confirm-dialog-char-count ${rejectionReason.length < 10 ? 'error' : ''}`}>
              {rejectionReason.length} / 10 caracteres mínimo
            </div>
            {rejectionError && (
              <div className="confirm-dialog-error-message">
                <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>error</span>
                {rejectionError}
              </div>
            )}
          </div>
          
          <div className="confirm-dialog-details">
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Empleado:</span>
              <span className="confirm-dialog-details-value">
                {transaction.Employee?.name || transaction.employee?.name || '—'}
              </span>
            </div>
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Cédula:</span>
              <span className="confirm-dialog-details-value">
                {transaction.Employee?.ci || transaction.employee?.ci || '—'}
              </span>
            </div>
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Monto solicitado:</span>
              <span className="confirm-dialog-details-value">
                ${Number(transaction.amountRequested || 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="confirm-dialog-actions">
          <button 
            className="btn btn-outline" 
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </button>
          <button 
            className="btn btn-danger"
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-small"></span>
                Procesando...
              </>
            ) : 'Sí, rechazar'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default RejectDialog
