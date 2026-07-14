import { useEffect } from 'react'
import './ConfirmDialog.css'

function ConfirmDialog({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = 'Confirmar', 
  cancelText = 'Cancelar',
  type = 'info', // 'info', 'warning', 'danger', 'success'
  details = null,
  loading = false,
  inputComponent = null // Componente de input personalizado (textarea, etc)
}) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  const handleConfirm = () => {
    if (!loading) {
      onConfirm()
    }
  }

  const getIcon = () => {
    switch (type) {
      case 'warning':
        return { icon: 'warning', color: '#f59e0b' }
      case 'danger':
        return { icon: 'error', color: '#dc2626' }
      case 'success':
        return { icon: 'check_circle', color: '#16a34a' }
      default:
        return { icon: 'info', color: '#3b82f6' }
    }
  }

  const { icon, color } = getIcon()

  return (
    <div className="confirm-dialog-overlay" onClick={handleBackdropClick}>
      <div className="confirm-dialog">
        <div className="confirm-dialog-icon" style={{ color }}>
          <span className="material-symbols-outlined">{icon}</span>
        </div>
        
        <div className="confirm-dialog-content">
          <h2 className="confirm-dialog-title">{title}</h2>
          <p className="confirm-dialog-message">{message}</p>
          
          {inputComponent && (
            <div style={{ marginTop: '1rem' }}>
              {inputComponent}
            </div>
          )}
          
          {details && (
            <div className="confirm-dialog-details">
              {details}
            </div>
          )}
        </div>

        <div className="confirm-dialog-actions">
          <button 
            className="btn btn-outline" 
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button 
            className={`btn ${type === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="spinner-small"></span>
                Procesando...
              </>
            ) : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
