import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

const STEPS = [
  { id: 1, title: 'Datos de la empresa', icon: 'business' },
  { id: 2, title: 'Representante legal', icon: 'person' },
  { id: 3, title: 'Documentos corporativos', icon: 'description' },
  { id: 4, title: 'Confirmación', icon: 'check_circle' },
]

const BUSINESS_TYPES = [
  'C.A.',
  'S.R.L.',
  'S.A.',
  'Asociación Civil',
  'Fundación',
  'Cooperativa',
  'Otro',
]

const ESTADOS = [
  'Amazonas', 'Anzoátegui', 'Apure', 'Aragua', 'Barinas', 'Bolívar', 'Carabobo',
  'Cojedes', 'Delta Amacuro', 'Distrito Capital', 'Falcón', 'Guárico', 'Lara',
  'Mérida', 'Miranda', 'Monagas', 'Nueva Esparta', 'Portuguesa', 'Sucre',
  'Táchira', 'Trujillo', 'Vargas', 'Yaracuy', 'Zulia',
]

function CompanyKYC() {
  const { user, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Estado del KYC existente
  const [kycStatus, setKycStatus] = useState(null)

  // Formulario
  const [formData, setFormData] = useState({
    // Paso 1: Datos de la empresa
    businessName: '',
    commercialName: '',
    rif: '',
    businessType: 'C.A.',
    incorporationDate: '',
    fiscalAddress: '',
    city: '',
    state: 'Distrito Capital',
    postalCode: '',
    
    // Paso 2: Representante legal
    legalRepName: '',
    legalRepDocument: '',
    legalRepPosition: 'Presidente',
    legalRepPhone: '',
    legalRepEmail: '',
    
    // Paso 3: Documentos
    rifDocument: '',
    commercialRegistryDocument: '',
    legalRepIdDocument: '',
    addressProofDocument: '',
    bankReferenceDocument: '',
  })

  // Verificar estado del KYC al cargar
  useEffect(() => {
    checkKYCStatus()
  }, [])

  const checkKYCStatus = async () => {
    try {
      const res = await api.get('/kyc/company')
      if (res.data.status && res.data.status !== 'not_started') {
        setKycStatus(res.data)
      }
    } catch (err) {
      console.error('Error al verificar KYC:', err)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    setError('')
  }

  // Subir archivo
  const handleFileUpload = (e, field) => {
    const file = e.target.files[0]
    if (!file) return

    // Validar tamaño (máx 10MB para documentos corporativos)
    if (file.size > 10 * 1024 * 1024) {
      setError('El archivo es muy grande. Máximo 10MB.')
      return
    }

    // Validar tipo
    const validTypes = ['image/', 'application/pdf']
    const isValid = validTypes.some(type => file.type.startsWith(type))
    if (!isValid) {
      setError('Solo se permiten imágenes o archivos PDF.')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      setFormData(prev => ({ ...prev, [field]: event.target.result }))
      setError('')
    }
    reader.readAsDataURL(file)
  }

  // Navegación
  const nextStep = () => {
    setError('')
    
    // Validaciones por paso
    if (step === 1) {
      if (!formData.businessName || !formData.rif || !formData.businessType || 
          !formData.fiscalAddress || !formData.city || !formData.state) {
        setError('Por favor completa todos los campos obligatorios de la empresa')
        return
      }
    }

    if (step === 2) {
      if (!formData.legalRepName || !formData.legalRepDocument || 
          !formData.legalRepPhone || !formData.legalRepEmail) {
        setError('Por favor completa todos los datos del representante legal')
        return
      }
      // Validar email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(formData.legalRepEmail)) {
        setError('Por favor ingresa un email válido')
        return
      }
    }

    if (step === 3) {
      if (!formData.rifDocument || !formData.commercialRegistryDocument || 
          !formData.legalRepIdDocument || !formData.addressProofDocument) {
        setError('Debes subir todos los documentos obligatorios')
        return
      }
    }

    setStep(step + 1)
  }

  const prevStep = () => {
    setError('')
    setStep(step - 1)
  }

  // Submit
  const handleSubmit = async () => {
    setLoading(true)
    setError('')

    try {
      await api.post('/kyc/company', formData)
      setSuccess(true)
      await refreshUser()
      
      // Redirigir después de 2 segundos
      setTimeout(() => {
        navigate('/panel')
      }, 2000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al enviar la verificación')
    } finally {
      setLoading(false)
    }
  }

  // Si ya tiene KYC aprobado o en revisión
  if (kycStatus && kycStatus.status !== 'rejected') {
    return (
      <div className="kyc-container">
        <div className="kyc-card">
          <div className="kyc-status-display">
            {kycStatus.status === 'approved' && (
              <>
                <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#16a34a' }}>verified</span>
                <h2>Empresa Verificada</h2>
                <p>Tu empresa ha sido verificada exitosamente y está activa en la plataforma.</p>
                <button className="btn btn-primary" onClick={() => navigate('/panel')}>
                  Ir al panel
                </button>
              </>
            )}
            {kycStatus.status === 'pending' && (
              <>
                <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#f59e0b' }}>pending</span>
                <h2>Verificación en Proceso</h2>
                <p>Estamos revisando la documentación de tu empresa. Te notificaremos cuando esté lista.</p>
                <small>Enviado: {new Date(kycStatus.submittedAt).toLocaleString('es-VE')}</small>
              </>
            )}
            {kycStatus.status === 'in_review' && (
              <>
                <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#3b82f6' }}>visibility</span>
                <h2>En Revisión</h2>
                <p>Un administrador está verificando la documentación de tu empresa.</p>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Si fue rechazado
  if (kycStatus && kycStatus.status === 'rejected') {
    return (
      <div className="kyc-container">
        <div className="kyc-card">
          <div className="kyc-status-display">
            <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#dc2626' }}>cancel</span>
            <h2>Verificación Rechazada</h2>
            <div style={{ background: '#fee2e2', padding: '1rem', borderRadius: 8, marginTop: '1rem', maxWidth: 500 }}>
              <strong style={{ color: '#991b1b' }}>Motivo:</strong>
              <p style={{ color: '#7f1d1d', margin: '0.5rem 0 0' }}>{kycStatus.rejectionReason}</p>
            </div>
            <button className="btn btn-primary" onClick={() => setKycStatus(null)} style={{ marginTop: '1.5rem' }}>
              Corregir y reenviar
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Flujo de verificación exitoso
  if (success) {
    return (
      <div className="kyc-container">
        <div className="kyc-card">
          <div className="kyc-status-display">
            <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#16a34a' }}>check_circle</span>
            <h2>¡Verificación Enviada!</h2>
            <p>Revisaremos la documentación de tu empresa en breve. Te notificaremos cuando esté aprobada.</p>
            <div className="loading-spinner" style={{ marginTop: '1rem' }}></div>
            <small>Redirigiendo...</small>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="kyc-container">
      <div className="kyc-card">
        {/* Header */}
        <div className="kyc-header">
          <h1>Verificación de Empresa (KYC)</h1>
          <p>Completa la verificación corporativa para activar tu cuenta</p>
        </div>

        {/* Progress */}
        <div className="kyc-progress">
          {STEPS.map((s) => (
            <div key={s.id} className={`kyc-progress-step ${step >= s.id ? 'active' : ''} ${step === s.id ? 'current' : ''}`}>
              <div className="kyc-progress-circle">
                {step > s.id ? (
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>check</span>
                ) : (
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{s.icon}</span>
                )}
              </div>
              <span className="kyc-progress-label">{s.title}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="auth-error" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        {/* Step Content */}
        <div className="kyc-step-content">
          {/* PASO 1: Datos de la empresa */}
          {step === 1 && (
            <div className="kyc-form">
              <h2>Datos de la Empresa</h2>
              <p className="kyc-step-desc">Información corporativa registrada legalmente</p>

              <div className="auth-field">
                <label>Razón social *</label>
                <input type="text" name="businessName" value={formData.businessName} onChange={handleChange} 
                  placeholder="Empresa XYZ, C.A." />
              </div>

              <div className="auth-field">
                <label>Nombre comercial</label>
                <input type="text" name="commercialName" value={formData.commercialName} onChange={handleChange} 
                  placeholder="XYZ" />
              </div>

              <div className="kyc-row">
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>RIF *</label>
                  <input type="text" name="rif" value={formData.rif} onChange={handleChange} 
                    placeholder="J-12345678-9" />
                </div>
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Tipo de empresa *</label>
                  <select name="businessType" value={formData.businessType} onChange={handleChange}>
                    {BUSINESS_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="auth-field">
                <label>Fecha de constitución</label>
                <input type="date" name="incorporationDate" value={formData.incorporationDate} onChange={handleChange} />
              </div>

              <div className="auth-field">
                <label>Dirección fiscal *</label>
                <textarea name="fiscalAddress" value={formData.fiscalAddress} onChange={handleChange} rows="3" 
                  placeholder="Dirección completa del domicilio fiscal..." />
              </div>

              <div className="kyc-row">
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Ciudad *</label>
                  <input type="text" name="city" value={formData.city} onChange={handleChange} 
                    placeholder="Caracas" />
                </div>
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Estado *</label>
                  <select name="state" value={formData.state} onChange={handleChange}>
                    {ESTADOS.map(estado => (
                      <option key={estado} value={estado}>{estado}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="auth-field">
                <label>Código postal</label>
                <input type="text" name="postalCode" value={formData.postalCode} onChange={handleChange} 
                  placeholder="1010" />
              </div>
            </div>
          )}

          {/* PASO 2: Representante legal */}
          {step === 2 && (
            <div className="kyc-form">
              <h2>Representante Legal</h2>
              <p className="kyc-step-desc">Datos de la persona autorizada legalmente para representar a la empresa</p>

              <div className="auth-field">
                <label>Nombre completo *</label>
                <input type="text" name="legalRepName" value={formData.legalRepName} onChange={handleChange} 
                  placeholder="Juan Pérez García" />
              </div>

              <div className="auth-field">
                <label>Cédula *</label>
                <input type="text" name="legalRepDocument" value={formData.legalRepDocument} onChange={handleChange} 
                  placeholder="V-12345678" />
              </div>

              <div className="auth-field">
                <label>Cargo</label>
                <input type="text" name="legalRepPosition" value={formData.legalRepPosition} onChange={handleChange} 
                  placeholder="Presidente, Director, Gerente General..." />
              </div>

              <div className="auth-field">
                <label>Teléfono *</label>
                <input type="tel" name="legalRepPhone" value={formData.legalRepPhone} onChange={handleChange} 
                  placeholder="+58 412-1234567" />
              </div>

              <div className="auth-field">
                <label>Email *</label>
                <input type="email" name="legalRepEmail" value={formData.legalRepEmail} onChange={handleChange} 
                  placeholder="representante@empresa.com" />
              </div>
            </div>
          )}

          {/* PASO 3: Documentos */}
          {step === 3 && (
            <div className="kyc-form">
              <h2>Documentos Corporativos</h2>
              <p className="kyc-step-desc">Sube copias digitales de los documentos legales de la empresa</p>

              <div className="kyc-photo-section">
                <h3>Copia del RIF *</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.5rem 0' }}>
                  Documento de registro fiscal de la empresa
                </p>
                {!formData.rifDocument ? (
                  <label className="btn btn-primary">
                    <span className="material-symbols-outlined">upload</span>
                    Subir RIF
                    <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, 'rifDocument')} hidden />
                  </label>
                ) : (
                  <div className="kyc-doc-preview">
                    <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#16a34a' }}>description</span>
                    <span>✓ Documento cargado</span>
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, rifDocument: '' }))}>
                      Cambiar
                    </button>
                  </div>
                )}
              </div>

              <div className="kyc-photo-section">
                <h3>Registro Mercantil *</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.5rem 0' }}>
                  Acta constitutiva o documento de registro mercantil
                </p>
                {!formData.commercialRegistryDocument ? (
                  <label className="btn btn-primary">
                    <span className="material-symbols-outlined">upload</span>
                    Subir Registro Mercantil
                    <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, 'commercialRegistryDocument')} hidden />
                  </label>
                ) : (
                  <div className="kyc-doc-preview">
                    <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#16a34a' }}>description</span>
                    <span>✓ Documento cargado</span>
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, commercialRegistryDocument: '' }))}>
                      Cambiar
                    </button>
                  </div>
                )}
              </div>

              <div className="kyc-photo-section">
                <h3>Cédula del Representante Legal *</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.5rem 0' }}>
                  Copia de la cédula del representante legal
                </p>
                {!formData.legalRepIdDocument ? (
                  <label className="btn btn-primary">
                    <span className="material-symbols-outlined">upload</span>
                    Subir Cédula
                    <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, 'legalRepIdDocument')} hidden />
                  </label>
                ) : (
                  <div className="kyc-doc-preview">
                    <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#16a34a' }}>description</span>
                    <span>✓ Documento cargado</span>
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, legalRepIdDocument: '' }))}>
                      Cambiar
                    </button>
                  </div>
                )}
              </div>

              <div className="kyc-photo-section">
                <h3>Comprobante de Domicilio Fiscal *</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.5rem 0' }}>
                  Factura de servicios o documento que acredite el domicilio fiscal
                </p>
                {!formData.addressProofDocument ? (
                  <label className="btn btn-primary">
                    <span className="material-symbols-outlined">upload</span>
                    Subir Comprobante
                    <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, 'addressProofDocument')} hidden />
                  </label>
                ) : (
                  <div className="kyc-doc-preview">
                    <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#16a34a' }}>description</span>
                    <span>✓ Documento cargado</span>
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, addressProofDocument: '' }))}>
                      Cambiar
                    </button>
                  </div>
                )}
              </div>

              <div className="kyc-photo-section">
                <h3>Referencia Bancaria (Opcional)</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.5rem 0' }}>
                  Carta de referencia bancaria de la empresa
                </p>
                {!formData.bankReferenceDocument ? (
                  <label className="btn btn-outline btn-sm">
                    <span className="material-symbols-outlined">upload</span>
                    Subir Referencia
                    <input type="file" accept="image/*,application/pdf" onChange={(e) => handleFileUpload(e, 'bankReferenceDocument')} hidden />
                  </label>
                ) : (
                  <div className="kyc-doc-preview">
                    <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#16a34a' }}>description</span>
                    <span>✓ Documento cargado</span>
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, bankReferenceDocument: '' }))}>
                      Cambiar
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PASO 4: Confirmación */}
          {step === 4 && (
            <div className="kyc-form">
              <h2>Confirmación</h2>
              <p className="kyc-step-desc">Revisa la información de tu empresa antes de enviar</p>

              <div className="kyc-summary">
                <div className="kyc-summary-section">
                  <h3>Datos de la Empresa</h3>
                  <p><strong>Razón social:</strong> {formData.businessName}</p>
                  {formData.commercialName && <p><strong>Nombre comercial:</strong> {formData.commercialName}</p>}
                  <p><strong>RIF:</strong> {formData.rif}</p>
                  <p><strong>Tipo:</strong> {formData.businessType}</p>
                  {formData.incorporationDate && <p><strong>Constitución:</strong> {formData.incorporationDate}</p>}
                </div>

                <div className="kyc-summary-section">
                  <h3>Dirección Fiscal</h3>
                  <p>{formData.fiscalAddress}</p>
                  <p>{formData.city}, {formData.state} {formData.postalCode}</p>
                </div>

                <div className="kyc-summary-section">
                  <h3>Representante Legal</h3>
                  <p><strong>Nombre:</strong> {formData.legalRepName}</p>
                  <p><strong>Cédula:</strong> {formData.legalRepDocument}</p>
                  <p><strong>Cargo:</strong> {formData.legalRepPosition}</p>
                  <p><strong>Teléfono:</strong> {formData.legalRepPhone}</p>
                  <p><strong>Email:</strong> {formData.legalRepEmail}</p>
                </div>

                <div className="kyc-summary-section">
                  <h3>Documentos Cargados</h3>
                  <div className="kyc-summary-docs">
                    <span className="status-badge success">✓ RIF</span>
                    <span className="status-badge success">✓ Registro Mercantil</span>
                    <span className="status-badge success">✓ Cédula representante</span>
                    <span className="status-badge success">✓ Comprobante domicilio</span>
                    {formData.bankReferenceDocument && <span className="status-badge success">✓ Referencia bancaria</span>}
                  </div>
                </div>

                <div style={{ background: '#dbeafe', padding: '1rem', borderRadius: 8, marginTop: '1rem' }}>
                  <p style={{ margin: 0, color: '#1e40af', fontSize: '0.9rem' }}>
                    Al enviar, declaras que toda la información y documentos son auténticos y están actualizados. 
                    La verificación puede tomar de 24 a 48 horas hábiles.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="kyc-footer">
          {step > 1 && (
            <button className="btn btn-outline" onClick={prevStep} disabled={loading}>
              <span className="material-symbols-outlined">arrow_back</span>
              Anterior
            </button>
          )}
          {step < 4 ? (
            <button className="btn btn-primary" onClick={nextStep}>
              Siguiente
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          ) : (
            <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Enviando...' : 'Enviar verificación'}
              <span className="material-symbols-outlined">send</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default CompanyKYC
