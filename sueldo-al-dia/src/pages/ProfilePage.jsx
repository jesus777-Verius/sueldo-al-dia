import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ProfilePhotoUpload from '../components/ProfilePhotoUpload'
import api from '../services/api'
import './ProfilePage.css'

function ProfilePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [employee, setEmployee] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profilePhoto, setProfilePhoto] = useState(null)

  useEffect(() => {
    fetchEmployeeData()
  }, [])

  const fetchEmployeeData = async () => {
    try {
      const res = await api.get(`/employees/${user.employeeId}`)
      const emp = res.data.data || res.data
      setEmployee(emp)
      setProfilePhoto(emp.profilePhoto || user.profilePhoto || null)
      setLoading(false)
    } catch (err) {
      console.error('Error al cargar datos:', err)
      setLoading(false)
    }
  }

  const handlePhotoUpdate = (newPhoto) => {
    setProfilePhoto(newPhoto)
  }

  if (loading) {
    return (
      <div className="profile-page">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Cargando perfil...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="profile-page">
      <header className="profile-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1>Mi Perfil</h1>
        <div style={{ width: 40 }}></div>
      </header>

      <main className="profile-content">
        <div className="profile-photo-section">
          <ProfilePhotoUpload
            userId={user.id}
            employeeId={user.employeeId}
            currentPhoto={profilePhoto}
            onPhotoUpdate={handlePhotoUpdate}
          />
        </div>

        <div className="profile-info-card">
          <h2 className="card-title">
            <span className="material-symbols-outlined">badge</span>
            Información personal
          </h2>

          <div className="info-grid">
            <div className="info-item">
              <span className="material-symbols-outlined">person</span>
              <div>
                <p className="label">Nombre completo</p>
                <p className="value">{employee?.name || user?.name || '—'}</p>
              </div>
            </div>

            <div className="info-item">
              <span className="material-symbols-outlined">badge</span>
              <div>
                <p className="label">Cédula</p>
                <p className="value">{employee?.ci || user?.ci || '—'}</p>
              </div>
            </div>

            <div className="info-item">
              <span className="material-symbols-outlined">email</span>
              <div>
                <p className="label">Correo</p>
                <p className="value">{user?.email || '—'}</p>
              </div>
            </div>

            <div className="info-item">
              <span className="material-symbols-outlined">phone</span>
              <div>
                <p className="label">Teléfono</p>
                <p className="value">{employee?.phone || user?.phone || '—'}</p>
              </div>
            </div>

            {employee?.Department && (
              <div className="info-item">
                <span className="material-symbols-outlined">business</span>
                <div>
                  <p className="label">Departamento</p>
                  <p className="value">{employee.Department.name}</p>
                </div>
              </div>
            )}

            {employee?.Company && (
              <div className="info-item">
                <span className="material-symbols-outlined">domain</span>
                <div>
                  <p className="label">Empresa</p>
                  <p className="value">{employee.Company.commercialName || employee.Company.businessName}</p>
                </div>
              </div>
            )}

            <div className="info-item">
              <span className="material-symbols-outlined">payments</span>
              <div>
                <p className="label">Método de pago</p>
                <p className="value">{employee?.paymentMethodType || 'No configurado'}</p>
              </div>
            </div>

            {user?.kycStatus && (
              <div className="info-item">
                <span className="material-symbols-outlined">verified_user</span>
                <div>
                  <p className="label">Verificación KYC</p>
                  <p className={`value status-${user.kycStatus}`}>
                    {user.kycStatus === 'approved' && '✅ Verificado'}
                    {user.kycStatus === 'pending' && '⏳ Pendiente'}
                    {user.kycStatus === 'in_review' && '🔍 En revisión'}
                    {user.kycStatus === 'rejected' && '❌ Rechazado'}
                    {!user.kycStatus && '⚠️ Sin verificar'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default ProfilePage
