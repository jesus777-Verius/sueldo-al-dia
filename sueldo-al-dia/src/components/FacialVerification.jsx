import { useState, useRef, useEffect } from 'react'
import './FacialVerification.css'

function FacialVerification({ onCapture, onSkip }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [stream, setStream] = useState(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [checking, setChecking] = useState(false)
  
  const steps = [
    { id: 'center', title: 'Centra tu rostro', icon: '😊', instruction: 'Mira directamente a la cámara' },
    { id: 'smile', title: 'Sonríe', icon: '😄', instruction: 'Muestra una sonrisa natural' },
    { id: 'blink', title: 'Parpadea', icon: '👁️', instruction: 'Cierra y abre los ojos' },
    { id: 'turnLeft', title: 'Gira a la izquierda', icon: '◀️', instruction: 'Gira tu cabeza lentamente a la izquierda' },
    { id: 'turnRight', title: 'Gira a la derecha', icon: '▶️', instruction: 'Gira tu cabeza lentamente a la derecha' },
  ]

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: false
      })
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
        videoRef.current.play()
      }
      
      setStream(mediaStream)
      setCameraActive(true)
      setCurrentStep(0)
    } catch (err) {
      console.error('Error al acceder a la cámara:', err)
      alert('No se pudo acceder a la cámara. Por favor verifica los permisos.')
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
    }
    setCameraActive(false)
  }

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return null

    const canvas = canvasRef.current
    const video = videoRef.current
    
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)
    
    return canvas.toDataURL('image/jpeg', 0.9)
  }

  const simulateVerification = async () => {
    setChecking(true)
    
    // Simular tiempo de procesamiento (más corto)
    await new Promise(resolve => setTimeout(resolve, 800))
    
    // Avanzar al siguiente paso
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1)
      setChecking(false)
    } else {
      // Último paso: capturar foto final
      const photo = captureFrame()
      setCapturedPhoto(photo)
      stopCamera()
      setChecking(false)
    }
  }

  const handleConfirmPhoto = () => {
    if (onCapture) {
      onCapture(capturedPhoto)
    }
  }

  const handleRetake = () => {
    setCapturedPhoto(null)
    startCamera()
  }

  if (capturedPhoto) {
    return (
      <div className="facial-container">
        <div className="facial-card">
          <div className="facial-success">
            <div className="success-icon">✅</div>
            <h2>¡Verificación completada!</h2>
            <p>Tu selfie ha sido capturada exitosamente</p>
          </div>

          <div className="captured-preview">
            <img src={capturedPhoto} alt="Selfie capturada" />
          </div>

          <div className="facial-actions">
            <button className="btn-secondary" onClick={handleRetake}>
              <span className="material-symbols-outlined">refresh</span>
              Volver a tomar
            </button>
            <button className="btn-primary" onClick={handleConfirmPhoto}>
              <span className="material-symbols-outlined">check_circle</span>
              Confirmar y continuar
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!cameraActive) {
    return (
      <div className="facial-container">
        <div className="facial-card">
          <div className="facial-header">
            <h2>Verificación Facial</h2>
            <p>Vamos a verificar tu identidad con reconocimiento facial</p>
          </div>

          <div className="facial-preview-placeholder">
            <span className="material-symbols-outlined">photo_camera</span>
            <p>La cámara se activará al continuar</p>
          </div>

          <div className="facial-instructions">
            <h3>Instrucciones:</h3>
            <ul>
              <li>✓ Asegúrate de tener buena iluminación</li>
              <li>✓ Retira gafas o accesorios que cubran tu rostro</li>
              <li>✓ Mira directamente a la cámara</li>
              <li>✓ Sigue las instrucciones en pantalla</li>
            </ul>
          </div>

          <div className="facial-actions">
            {onSkip && (
              <button className="btn-secondary" onClick={onSkip}>
                Omitir por ahora
              </button>
            )}
            <button className="btn-primary" onClick={startCamera}>
              <span className="material-symbols-outlined">videocam</span>
              Iniciar verificación
            </button>
          </div>
        </div>
      </div>
    )
  }

  const currentStepData = steps[currentStep]

  return (
    <div className="facial-container">
      <div className="facial-card">
        <div className="facial-header">
          <h2>Verificación Facial</h2>
          <div className="step-indicator">
            Paso {currentStep + 1} de {steps.length}
          </div>
        </div>

        <div className="camera-container">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="camera-video"
          />
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          
          {checking && (
            <div className="camera-overlay processing">
              <div className="processing-spinner"></div>
              <p>Analizando...</p>
            </div>
          )}

          <div className="camera-guide">
            <div className="face-oval"></div>
          </div>
        </div>

        <div className="instruction-panel">
          <div className="instruction-icon">{currentStepData.icon}</div>
          <h3>{currentStepData.title}</h3>
          <p>{currentStepData.instruction}</p>
        </div>

        <div className="facial-progress">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`progress-dot ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
            >
              {index < currentStep && <span className="material-symbols-outlined">check</span>}
            </div>
          ))}
        </div>

        <div className="facial-actions">
          <button className="btn-secondary" onClick={stopCamera}>
            <span className="material-symbols-outlined">close</span>
            Cancelar
          </button>
          <button
            className="btn-primary"
            onClick={simulateVerification}
            disabled={checking}
          >
            {checking ? (
              <>
                <span className="spinner-small"></span>
                Verificando...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined">check_circle</span>
                Verificar
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default FacialVerification
