import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Cargando...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (roles && !roles.includes(user.role)) {
    const redirectMap = {
      super_admin: '/admin',
      operador: '/operador',
      empresa_admin: '/panel',
      empresa_rrhh: '/panel',
      empresa_viewer: '/panel',
      empleado: '/empleado',
    }
    return <Navigate to={redirectMap[user.role] || '/'} replace />
  }

  return children
}
