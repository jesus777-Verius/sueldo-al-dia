import { useState } from 'react'
import api from '../services/api'
import './ProfilePhotoUpload.css'

function ProfilePhotoUpload({ userId, employeeId, currentPhoto, onPhotoUpdate }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Solo se permiten imágenes (JPG, PNG, etc.)')
      setTimeout(() => setError(''), 3000)
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('La imagen no debe superar 5MB')
      setTimeout(() => setError(''), 3000)
      return
    }

    setUploading(true)
    setError('')

    try {
      const reader = new FileReader()
      reader.onloadend = async () => {
        const base64 = reader.result

        // Actualizar en backend
        if (employeeId) {
          await api.patch(`/employees/${employeeId}`, { profilePhoto: base64 })
        } else if (userId) {
          await api.patch(`/auth/profile`, { profilePhoto: base64 })
        }

        // Callback para actualizar en el componente padre
        if (onPhotoUpdate) {
          onPhotoUpdate(base64)
        }

        setUploading(false)
      }
      reader.onerror = () => {
        setError('Error al leer la imagen')
        setUploading(false)
      }
      reader.readAsDataURL(file)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al subir la foto')
      setUploading(false)
      setTimeout(() => setError(''), 3000)
    }
  }

  return (
    <div className="profile-photo-upload">
      <div className="photo-avatar">
        {currentPhoto ? (
          <img src={currentPhoto} alt="Perfil" className="avatar-image" />
        ) : (
          <span className="material-symbols-outlined avatar-placeholder">person</span>
        )}
        {uploading && (
          <div className="photo-loading">
            <div className="spinner-small"></div>
          </div>
        )}
      </div>

      <label htmlFor="photo-input" className="photo-upload-btn" title="Cambiar foto de perfil">
        <span className="material-symbols-outlined">photo_camera</span>
        <span>Cambiar foto</span>
        <input
          id="photo-input"
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          disabled={uploading}
          style={{ display: 'none' }}
        />
      </label>

      {error && (
        <div className="photo-error">
          <span className="material-symbols-outlined">error</span>
          {error}
        </div>
      )}

      {uploading && <p className="photo-uploading">Subiendo foto...</p>}
    </div>
  )
}

export default ProfilePhotoUpload
