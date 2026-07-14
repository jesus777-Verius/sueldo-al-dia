import { useAuth } from '../../context/AuthContext'
import DashboardHome from './DashboardHome'
import DashboardViewer from './DashboardViewer'

function DashboardRouter() {
  const { user } = useAuth()
  
  // Si es viewer, mostrar dashboard simplificado
  if (user?.role === 'empresa_viewer') {
    return <DashboardViewer />
  }
  
  // Para admin y rrhh, mostrar dashboard completo
  return <DashboardHome />
}

export default DashboardRouter
