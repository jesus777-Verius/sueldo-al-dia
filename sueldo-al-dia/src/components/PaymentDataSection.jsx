function PaymentDataSection({ employee }) {
  if (!employee) return null

  const hasPaymentMethod = !!employee.paymentMethodType
  const paymentDataComplete = employee.paymentDataComplete !== false

  return (
    <div style={{ borderTop: '2px solid #e2e8f0', marginTop: '0.75rem', paddingTop: '0.75rem' }}>
      <div style={{ fontWeight: 700, marginBottom: '0.5rem', color: '#1e293b', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="material-symbols-outlined" style={{ fontSize: '1.1rem', color: '#f97316' }}>account_balance</span>
        Datos bancarios del empleado
      </div>
      
      {hasPaymentMethod ? (
        <>
          {!paymentDataComplete && (
            <div style={{ 
              background: '#fef2f2', 
              border: '1px solid #fecaca', 
              borderRadius: '8px', 
              padding: '0.75rem', 
              marginBottom: '0.75rem',
              display: 'flex',
              alignItems: 'start',
              gap: '0.5rem'
            }}>
              <span className="material-symbols-outlined" style={{ fontSize: '1.2rem', color: '#dc2626' }}>warning</span>
              <div style={{ fontSize: '0.875rem', color: '#991b1b' }}>
                <strong>Advertencia:</strong> Los datos bancarios están incompletos. El pago puede fallar.
              </div>
            </div>
          )}
          
          <div className="confirm-dialog-details-row">
            <span className="confirm-dialog-details-label">Método:</span>
            <span className="confirm-dialog-details-value">
              {employee.paymentMethodType}
            </span>
          </div>
          
          {employee.paymentBank && (
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Banco:</span>
              <span className="confirm-dialog-details-value">
                {employee.paymentBank}
              </span>
            </div>
          )}
          
          {employee.paymentAccountNumber && (
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Cuenta:</span>
              <span className="confirm-dialog-details-value">
                {employee.paymentAccountNumber}
              </span>
            </div>
          )}
          
          {employee.paymentPhone && (
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Teléfono:</span>
              <span className="confirm-dialog-details-value">
                {employee.paymentPhone}
              </span>
            </div>
          )}
          
          {employee.paymentHolderId && (
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Cédula titular:</span>
              <span className="confirm-dialog-details-value">
                {employee.paymentHolderId}
              </span>
            </div>
          )}
          
          {employee.paymentHolderName && (
            <div className="confirm-dialog-details-row">
              <span className="confirm-dialog-details-label">Titular:</span>
              <span className="confirm-dialog-details-value">
                {employee.paymentHolderName}
              </span>
            </div>
          )}
        </>
      ) : (
        <div style={{ 
          background: '#fef2f2', 
          border: '1px solid #fecaca', 
          borderRadius: '8px', 
          padding: '1rem', 
          display: 'flex', 
          alignItems: 'center', 
          gap: '0.75rem' 
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '2rem', color: '#dc2626' }}>error</span>
          <div>
            <div style={{ fontWeight: 700, color: '#991b1b', marginBottom: '0.25rem' }}>
              Sin datos bancarios
            </div>
            <div style={{ fontSize: '0.875rem', color: '#991b1b' }}>
              El empleado no tiene configurado un método de pago. No se puede procesar este adelanto.
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PaymentDataSection
