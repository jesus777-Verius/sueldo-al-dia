import { useState, useEffect } from 'react'
import api from '../services/api'
import './PaymentMethodConfig.css'

function PaymentMethodConfig({ employeeId, initialData, onUpdate }) {
  const [editMode, setEditMode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  const [paymentData, setPaymentData] = useState({
    paymentMethodType: initialData?.paymentMethodType || '',
    paymentBank: initialData?.paymentBank || '',
    paymentAccountNumber: initialData?.paymentAccountNumber || '',
    paymentPhone: initialData?.paymentPhone || '',
    paymentHolderId: initialData?.paymentHolderId || '',
    paymentHolderName: initialData?.paymentHolderName || '',
  })

  useEffect(() => {
    if (initialData) {
      setPaymentData({
        paymentMethodType: initialData.paymentMethodType || '',
        paymentBank: initialData.paymentBank || '',
        paymentAccountNumber: initialData.paymentAccountNumber || '',
        paymentPhone: initialData.paymentPhone || '',
        paymentHolderId: initialData.paymentHolderId || '',
        paymentHolderName: initialData.paymentHolderName || '',
      })
    }
  }, [initialData])

  const fetchPaymentMethod = async () => {
    try {
      const response = await api.get(`/employees/${employeeId}`)
      const emp = response.data.data || response.data
      
      setPaymentData({
        paymentMethodType: emp.paymentMethodType || '',
        paymentBank: emp.paymentBank || '',
        paymentAccountNumber: emp.paymentAccountNumber || '',
        paymentPhone: emp.paymentPhone || '',
        paymentHolderId: emp.paymentHolderId || '',
        paymentHolderName: emp.paymentHolderName || '',
      })
    } catch (err) {
      console.error('Error al cargar método de pago:', err)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setPaymentData(prev => ({ ...prev, [name]: value }))
  }

  const handleSave = async () => {
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      await api.patch(`/employees/${employeeId}`, paymentData)
      setSuccess('✅ Método de pago actualizado correctamente')
      setEditMode(false)
      
      if (onUpdate) {
        onUpdate()
      }
      
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al actualizar método de pago')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setEditMode(false)
    fetchPaymentMethod() // Recargar datos originales
    setError('')
  }

  return (
    <div className="payment-method-card">
      <div className="payment-header">
        <h3>
          <span className="material-symbols-outlined">payments</span>
          Método de Pago
        </h3>
        {!editMode ? (
          <button className="btn-edit" onClick={() => setEditMode(true)}>
            <span className="material-symbols-outlined">
              {paymentData.paymentMethodType ? 'edit' : 'add'}
            </span>
            {paymentData.paymentMethodType ? 'Editar' : 'Configurar'}
          </button>
        ) : (
          <div className="edit-actions">
            <button className="btn-cancel" onClick={handleCancel} disabled={loading}>
              Cancelar
            </button>
            <button className="btn-save" onClick={handleSave} disabled={loading}>
              <span className="material-symbols-outlined">save</span>
              {loading ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="alert alert-error">
          <span className="material-symbols-outlined">error</span>
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <span className="material-symbols-outlined">check_circle</span>
          <p>{success}</p>
        </div>
      )}

      {editMode ? (
        <div className="payment-form">
          <div className="form-field">
            <label>
              <span className="material-symbols-outlined">payments</span>
              Tipo de método
            </label>
            <select
              name="paymentMethodType"
              value={paymentData.paymentMethodType}
              onChange={handleChange}
            >
              <option value="">Selecciona un método</option>
              <option value="PagoMovil">Pago Móvil</option>
              <option value="Transferencia">Transferencia Bancaria</option>
              <option value="Efectivo">Efectivo</option>
            </select>
          </div>

          {(paymentData.paymentMethodType === 'PagoMovil' || paymentData.paymentMethodType === 'Transferencia') && (
            <>
              <div className="form-field">
                <label>
                  <span className="material-symbols-outlined">account_balance</span>
                  Banco
                </label>
                <select
                  name="paymentBank"
                  value={paymentData.paymentBank}
                  onChange={handleChange}
                >
                  <option value="">Selecciona tu banco</option>
                  <option value="Banco Mercantil">Banco Mercantil</option>
                  <option value="Banco de Venezuela">Banco de Venezuela</option>
                  <option value="Banesco">Banesco</option>
                  <option value="Banco Provincial">Banco Provincial</option>
                  <option value="Bancaribe">Bancaribe</option>
                  <option value="BOD">Banco Occidental de Descuento (BOD)</option>
                  <option value="Banco Bicentenario">Banco Bicentenario</option>
                  <option value="Banco del Tesoro">Banco del Tesoro</option>
                </select>
              </div>

              {paymentData.paymentMethodType === 'Transferencia' && (
                <div className="form-field">
                  <label>
                    <span className="material-symbols-outlined">credit_card</span>
                    Número de cuenta
                  </label>
                  <input
                    type="text"
                    name="paymentAccountNumber"
                    value={paymentData.paymentAccountNumber}
                    onChange={handleChange}
                    placeholder="0000-0000-00-0000000000"
                  />
                </div>
              )}

              {paymentData.paymentMethodType === 'PagoMovil' && (
                <div className="form-field">
                  <label>
                    <span className="material-symbols-outlined">phone</span>
                    Teléfono asociado
                  </label>
                  <input
                    type="tel"
                    name="paymentPhone"
                    value={paymentData.paymentPhone}
                    onChange={handleChange}
                    placeholder="0424-1234567"
                  />
                </div>
              )}

              <div className="form-field">
                <label>
                  <span className="material-symbols-outlined">badge</span>
                  Cédula del titular
                </label>
                <input
                  type="text"
                  name="paymentHolderId"
                  value={paymentData.paymentHolderId}
                  onChange={handleChange}
                  placeholder="V-12345678"
                />
              </div>

              <div className="form-field">
                <label>
                  <span className="material-symbols-outlined">person</span>
                  Nombre del titular
                </label>
                <input
                  type="text"
                  name="paymentHolderName"
                  value={paymentData.paymentHolderName}
                  onChange={handleChange}
                  placeholder="Nombre completo"
                />
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="payment-info">
          {!paymentData.paymentMethodType ? (
            <div className="alert alert-warning">
              <span className="material-symbols-outlined">warning</span>
              <div>
                <strong>No configurado</strong>
                <p>Configura tu método de pago para poder solicitar adelantos</p>
              </div>
            </div>
          ) : (
            <div className="payment-details">
              <div className="payment-item">
                <span className="material-symbols-outlined">payments</span>
                <div>
                  <p className="item-label">Tipo</p>
                  <p className="item-value">{paymentData.paymentMethodType}</p>
                </div>
              </div>

              {paymentData.paymentBank && (
                <div className="payment-item">
                  <span className="material-symbols-outlined">account_balance</span>
                  <div>
                    <p className="item-label">Banco</p>
                    <p className="item-value">{paymentData.paymentBank}</p>
                  </div>
                </div>
              )}

              {paymentData.paymentAccountNumber && (
                <div className="payment-item">
                  <span className="material-symbols-outlined">credit_card</span>
                  <div>
                    <p className="item-label">Cuenta</p>
                    <p className="item-value">{paymentData.paymentAccountNumber}</p>
                  </div>
                </div>
              )}

              {paymentData.paymentPhone && (
                <div className="payment-item">
                  <span className="material-symbols-outlined">phone</span>
                  <div>
                    <p className="item-label">Teléfono</p>
                    <p className="item-value">{paymentData.paymentPhone}</p>
                  </div>
                </div>
              )}

              {paymentData.paymentHolderName && (
                <div className="payment-item">
                  <span className="material-symbols-outlined">person</span>
                  <div>
                    <p className="item-label">Titular</p>
                    <p className="item-value">{paymentData.paymentHolderName}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default PaymentMethodConfig
