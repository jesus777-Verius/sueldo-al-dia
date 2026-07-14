import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import FacialVerification from '../components/FacialVerification'

const STEPS = [
  { id: 1, title: 'Datos personales', icon: 'person' },
  { id: 2, title: 'Documento de identidad', icon: 'badge' },
  { id: 3, title: 'Verificación facial', icon: 'face' },
  { id: 4, title: 'Comprobante de domicilio', icon: 'home' },
  { id: 5, title: 'Confirmación', icon: 'check_circle' },
]

function EmployeeKYC() {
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
    // Paso 1: Datos personales
    fullName: user?.name || '',
    documentType: 'V',
    documentNumber: user?.ci || '',
    dateOfBirth: '',
    nationality: 'Venezolana',
    phone: user?.phone || '',
    
    // Paso 4: Dirección
    address: '',
    city: '',
    state: '',
    postalCode: '',
    
    // Fotos
    documentFrontPhoto: '',
    documentBackPhoto: '',
    selfiePhoto: '',
    addressProofPhoto: '',
  })

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [capturedPhoto, setCapturedPhoto] = useState(null)

  // Verificar estado del KYC al cargar
  useEffect(() => {
    let mounted = true
    
    const checkKYCStatus = async () => {
      try {
        const res = await api.get('/kyc/employee')
        if (mounted && res.data.status && res.data.status !== 'not_started') {
          setKycStatus(res.data)
        }
      } catch (err) {
        // Silenciar el error si no hay KYC (es normal)
        if (err.response?.status !== 404) {
          console.error('Error al verificar KYC:', err)
        }
      }
    }
    
    checkKYCStatus()
    
    return () => {
      mounted = false
    }
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    setError('')
  }

  // ========== CÁMARA ==========
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: 640, height: 480 } 
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
        setCameraActive(true)
      }
    } catch (err) {
      setError('No se pudo acceder a la cámara. Verifica los permisos.')
    }
  }

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks()
      tracks.forEach(track => track.stop())
      videoRef.current.srcObject = null
      setCameraActive(false)
    }
  }

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)
    
    const photo = canvas.toDataURL('image/jpeg', 0.8)
    setCapturedPhoto(photo)
    stopCamera()
  }

  const retakePhoto = () => {
    setCapturedPhoto(null)
    startCamera()
  }

  const confirmPhoto = (field) => {
    setFormData(prev => ({ ...prev, [field]: capturedPhoto }))
    setCapturedPhoto(null)
  }

  // ========== SUBIR ARCHIVO ==========
  const handleFileUpload = (e, field) => {
    const file = e.target.files[0]
    if (!file) return

    // Validar tamaño (máx 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('El archivo es muy grande. Máximo 5MB.')
      return
    }

    // Validar tipo
    if (!file.type.startsWith('image/')) {
      setError('Solo se permiten imágenes.')
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      setFormData(prev => ({ ...prev, [field]: event.target.result }))
      setError('')
    }
    reader.readAsDataURL(file)
  }

  // ========== NAVEGACIÓN ==========
  const nextStep = () => {
    setError('')
    
    // Validaciones por paso
    if (step === 1) {
      if (!formData.fullName || !formData.documentNumber || !formData.dateOfBirth || !formData.phone) {
        setError('Por favor completa todos los campos obligatorios')
        return
      }
    }

    if (step === 2) {
      if (!formData.documentFrontPhoto) {
        setError('Debes capturar o subir la foto frontal de tu cédula')
        return
      }
    }

    if (step === 3) {
      if (!formData.selfiePhoto) {
        setError('Debes capturar tu selfie de verificación')
        return
      }
    }

    if (step === 4) {
      if (!formData.address || !formData.city || !formData.state || !formData.addressProofPhoto) {
        setError('Por favor completa tu dirección y sube el comprobante de domicilio')
        return
      }
    }

    setStep(step + 1)
  }

  const prevStep = () => {
    setError('')
    setStep(step - 1)
  }

  // ========== SUBMIT ==========
  const handleSubmit = async () => {
    setLoading(true)
    setError('')

    try {
      // Enviar KYC
      await api.post('/kyc/employee', formData)
      
      // Auto-completar perfil del empleado con los datos del KYC
      if (user.employeeId) {
        try {
          await api.patch(`/employees/${user.employeeId}`, {
            name: formData.fullName,
            ci: `${formData.documentType}-${formData.documentNumber}`,
            phone: formData.phone,
          })
        } catch (err) {
          console.error('Error al actualizar perfil:', err)
        }
      }
      
      setSuccess(true)
      await refreshUser()
      
      // Redirigir después de 2 segundos
      setTimeout(() => {
        navigate('/empleado')
      }, 2000)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al enviar la verificación')
    } finally {
      setLoading(false)
    }
  }

  // Handler para FacialVerification
  const handleFacialCapture = (photo) => {
    setFormData(prev => ({ ...prev, selfiePhoto: photo }))
    setStep(4) // Avanzar al siguiente paso automáticamente
  }

  // Si ya tiene KYC aprobado o en revisión
  if (kycStatus && kycStatus.status !== 'rejected') {
    return (
      <div className="kyc-container">
        <div className="kyc-card">
          <div className="kyc-status-display">
            {kycStatus.status === 'approved' && (
              <>
                <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#16a34a' }}>check_circle</span>
                <h2>Verificación Aprobada</h2>
                <p>Tu identidad ha sido verificada exitosamente.</p>
                <button className="btn btn-primary" onClick={() => navigate('/empleado')}>
                  Ir al portal
                </button>
              </>
            )}
            {kycStatus.status === 'pending' && (
              <>
                <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#f59e0b' }}>pending</span>
                <h2>Verificación en Proceso</h2>
                <p>Estamos revisando tu información. Te notificaremos cuando esté lista.</p>
                <small>Enviado: {new Date(kycStatus.submittedAt).toLocaleString('es-VE')}</small>
              </>
            )}
            {kycStatus.status === 'in_review' && (
              <>
                <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#3b82f6' }}>visibility</span>
                <h2>En Revisión</h2>
                <p>Un operador está verificando tus documentos.</p>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Si fue rechazado, mostrar motivo y permitir reenvío
  if (kycStatus && kycStatus.status === 'rejected') {
    return (
      <div className="kyc-container">
        <div className="kyc-card">
          <div className="kyc-status-display">
            <span className="material-symbols-outlined" style={{ fontSize: 64, color: '#dc2626' }}>cancel</span>
            <h2>Verificación Rechazada</h2>
            <div style={{ background: '#fee2e2', padding: '1rem', borderRadius: 8, marginTop: '1rem' }}>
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
            <p>Revisaremos tu información en breve. Te notificaremos cuando esté aprobada.</p>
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
          <h1>Verificación de Identidad (KYC)</h1>
          <p>Completa tu verificación para acceder a adelantos de nómina</p>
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
          {/* PASO 1: Datos personales */}
          {step === 1 && (
            <div className="kyc-form">
              <h2>Datos Personales</h2>
              <p className="kyc-step-desc">Ingresa tus datos tal como aparecen en tu documento de identidad</p>

              <div className="auth-field">
                <label>Nombre completo *</label>
                <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Juan Pérez García" />
              </div>

              <div className="kyc-row">
                <div className="auth-field" style={{ flex: '0 0 100px' }}>
                  <label>Tipo</label>
                  <select name="documentType" value={formData.documentType} onChange={handleChange}>
                    <option value="V">V</option>
                    <option value="E">E</option>
                    <option value="P">P</option>
                    <option value="J">J</option>
                  </select>
                </div>
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Número de cédula *</label>
                  <input type="text" name="documentNumber" value={formData.documentNumber} onChange={handleChange} placeholder="12345678" />
                </div>
              </div>

              <div className="kyc-row">
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Fecha de nacimiento *</label>
                  <input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} />
                </div>
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Nacionalidad</label>
                  <input type="text" name="nationality" value={formData.nationality} onChange={handleChange} />
                </div>
              </div>

              <div className="auth-field">
                <label>Teléfono *</label>
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+58 412-1234567" />
              </div>
            </div>
          )}

          {/* PASO 2: Foto de cédula */}
          {step === 2 && (
            <div className="kyc-form">
              <h2>Documento de Identidad</h2>
              <p className="kyc-step-desc">Captura o sube una foto clara de tu cédula (frente y reverso opcional)</p>

              <div className="kyc-photo-section">
                <h3>Foto Frontal *</h3>
                {!formData.documentFrontPhoto ? (
                  <>
                    {!cameraActive && !capturedPhoto && (
                      <div className="kyc-upload-area">
                        <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#cbd5e1' }}>badge</span>
                        <button className="btn btn-primary" onClick={startCamera}>
                          <span className="material-symbols-outlined">photo_camera</span>
                          Usar cámara
                        </button>
                        <span style={{ margin: '0.5rem 0', color: '#94a3b8' }}>o</span>
                        <label className="btn btn-outline">
                          <span className="material-symbols-outlined">upload</span>
                          Subir archivo
                          <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'documentFrontPhoto')} hidden />
                        </label>
                      </div>
                    )}
                    {cameraActive && (
                      <div className="kyc-camera">
                        <video ref={videoRef} autoPlay playsInline />
                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                        <div className="kyc-camera-controls">
                          <button className="btn btn-outline" onClick={stopCamera}>Cancelar</button>
                          <button className="btn btn-primary" onClick={capturePhoto}>
                            <span className="material-symbols-outlined">photo_camera</span>
                            Capturar
                          </button>
                        </div>
                      </div>
                    )}
                    {capturedPhoto && (
                      <div className="kyc-preview">
                        <img src={capturedPhoto} alt="Preview" />
                        <div className="kyc-camera-controls">
                          <button className="btn btn-outline" onClick={retakePhoto}>Tomar otra</button>
                          <button className="btn btn-primary" onClick={() => confirmPhoto('documentFrontPhoto')}>Usar esta foto</button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="kyc-preview">
                    <img src={formData.documentFrontPhoto} alt="Cédula frontal" />
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, documentFrontPhoto: '' }))}>
                      Cambiar foto
                    </button>
                  </div>
                )}
              </div>

              <div className="kyc-photo-section">
                <h3>Foto Reverso (opcional)</h3>
                {!formData.documentBackPhoto ? (
                  <label className="btn btn-outline btn-sm">
                    <span className="material-symbols-outlined">upload</span>
                    Subir reverso
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'documentBackPhoto')} hidden />
                  </label>
                ) : (
                  <div className="kyc-preview">
                    <img src={formData.documentBackPhoto} alt="Cédula reverso" style={{ maxHeight: 150 }} />
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, documentBackPhoto: '' }))}>
                      Cambiar
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PASO 3: Verificación Facial con cámara en vivo */}
          {step === 3 && (
            <div className="kyc-form">
              <FacialVerification
                onCapture={handleFacialCapture}
                onSkip={() => setStep(4)}
              />
            </div>
          )}

          {/* PASO 4: Domicilio */}
          {step === 4 && (
            <div className="kyc-form">
              <h2>Comprobante de Domicilio</h2>
              <p className="kyc-step-desc">Sube una factura de servicios o estado de cuenta reciente (no mayor a 3 meses)</p>

              <div className="auth-field">
                <label>Dirección completa *</label>
                <textarea name="address" value={formData.address} onChange={handleChange} rows="3" placeholder="Calle, edificio, número, urbanización..." />
              </div>

              <div className="kyc-row">
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Ciudad *</label>
                  <input type="text" name="city" value={formData.city} onChange={handleChange} placeholder="Caracas" />
                </div>
                <div className="auth-field" style={{ flex: 1 }}>
                  <label>Estado *</label>
                  <input type="text" name="state" value={formData.state} onChange={handleChange} placeholder="Distrito Capital" />
                </div>
              </div>

              <div className="auth-field">
                <label>Código postal</label>
                <input type="text" name="postalCode" value={formData.postalCode} onChange={handleChange} placeholder="1010" />
              </div>

              <div className="kyc-photo-section">
                <h3>Documento de comprobante *</h3>
                <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0.5rem 0' }}>
                  Puede ser factura de luz, agua, teléfono o estado de cuenta bancario
                </p>
                {!formData.addressProofPhoto ? (
                  <label className="btn btn-primary">
                    <span className="material-symbols-outlined">upload</span>
                    Subir comprobante
                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'addressProofPhoto')} hidden />
                  </label>
                ) : (
                  <div className="kyc-preview">
                    <img src={formData.addressProofPhoto} alt="Comprobante" />
                    <button className="btn btn-sm btn-outline" onClick={() => setFormData(prev => ({ ...prev, addressProofPhoto: '' }))}>
                      Cambiar documento
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PASO 5: Confirmación */}
          {step === 5 && (
            <div className="kyc-form">
              <h2>Confirmación</h2>
              <p className="kyc-step-desc">Revisa tu información antes de enviar</p>

              <div className="kyc-summary">
                <div className="kyc-summary-section">
                  <h3>Datos Personales</h3>
                  <p><strong>Nombre:</strong> {formData.fullName}</p>
                  <p><strong>Cédula:</strong> {formData.documentType}-{formData.documentNumber}</p>
                  <p><strong>Fecha de nacimiento:</strong> {formData.dateOfBirth}</p>
                  <p><strong>Teléfono:</strong> {formData.phone}</p>
                </div>

                <div className="kyc-summary-section">
                  <h3>Dirección</h3>
                  <p>{formData.address}</p>
                  <p>{formData.city}, {formData.state} {formData.postalCode}</p>
                </div>

                <div className="kyc-summary-section">
                  <h3>Documentos Cargados</h3>
                  <div className="kyc-summary-docs">
                    <span className="status-badge success">✓ Cédula frontal</span>
                    {formData.documentBackPhoto && <span className="status-badge success">✓ Cédula reverso</span>}
                    <span className="status-badge success">✓ Selfie</span>
                    <span className="status-badge success">✓ Comprobante domicilio</span>
                  </div>
                </div>

                <div style={{ background: '#dbeafe', padding: '1rem', borderRadius: 8, marginTop: '1rem' }}>
                  <p style={{ margin: 0, color: '#1e40af', fontSize: '0.9rem' }}>
                    Al enviar, declaras que toda la información es verdadera y precisa. La verificación puede tomar hasta 24 horas.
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
          {step < 5 ? (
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

export default EmployeeKYC
