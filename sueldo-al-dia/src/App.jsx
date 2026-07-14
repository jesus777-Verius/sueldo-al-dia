import { Routes, Route, Navigate } from 'react-router-dom'
import './App.css'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import OnboardingGuard from './components/OnboardingGuard'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import BiometricLogin from './pages/BiometricLogin'

import DashboardLayout from './pages/dashboard/DashboardLayout'
import DashboardRouter from './pages/dashboard/DashboardRouter'
import Employees from './pages/dashboard/Employees'
import Finances from './pages/dashboard/Finances'
import Integrations from './pages/dashboard/Integrations'
import Support from './pages/dashboard/Support'
import FondoGarantia from './pages/dashboard/FondoGarantia'
import Reportes from './pages/dashboard/Reportes'
import Notificaciones from './pages/dashboard/Notificaciones'
import PerfilEmpresa from './pages/dashboard/PerfilEmpresa'
import UsuariosInternos from './pages/dashboard/UsuariosInternos'
import Convenio from './pages/dashboard/Convenio'
import Departamentos from './pages/dashboard/Departamentos'
import MetodosPago from './pages/dashboard/MetodosPago'
import Auditoria from './pages/dashboard/Auditoria'
import ConfiguracionRoles from './pages/dashboard/ConfiguracionRoles'
import Solicitudes from './pages/dashboard/Solicitudes'
import ReporteNomina from './pages/dashboard/ReporteNomina'
import SolicitudesVinculacion from './pages/dashboard/SolicitudesVinculacion'
import CompanyKYC from './pages/dashboard/CompanyKYC'

import OperadorLayout from './pages/operador/OperadorLayout'
import OperadorHome from './pages/operador/OperadorHome'
import OperadorSolicitudes from './pages/operador/OperadorSolicitudes'
import OperadorHistorial from './pages/operador/OperadorHistorial'
import OperadorTickets from './pages/operador/OperadorTickets'

import AdminLayout from './pages/admin/AdminLayout'
import AdminHome from './pages/admin/AdminHome'
import AdminEmpresas from './pages/admin/AdminEmpresas'
import AdminVerificaciones from './pages/admin/AdminVerificaciones'
import AdminUsuarios from './pages/admin/AdminUsuarios'
import AdminOperadores from './pages/admin/AdminOperadores'
import AdminConfig from './pages/admin/AdminConfig'
import AdminAuditoria from './pages/admin/AdminAuditoria'
import AdminTransacciones from './pages/admin/AdminTransacciones'
import AdminFinanzas from './pages/admin/AdminFinanzas'
import AdminReportesAvanzado from './pages/admin/AdminReportesAvanzado'
import AdminTickets from './pages/admin/AdminTickets'
import AdminFondosGarantia from './pages/admin/AdminFondosGarantia'
import AdminEmpleadosGlobal from './pages/admin/AdminEmpleadosGlobal'
import AdminNotificaciones from './pages/admin/AdminNotificaciones'
import AdminSeguridad from './pages/admin/AdminSeguridad'
import AdminMetricasNegocio from './pages/admin/AdminMetricasNegocio'
import AdminIntegracionesGlobal from './pages/admin/AdminIntegracionesGlobal'
import AdminMetodosPagoGlobal from './pages/admin/AdminMetodosPagoGlobal'
import AdminDepartamentosGlobal from './pages/admin/AdminDepartamentosGlobal'
import AdminConciliacion from './pages/admin/AdminConciliacion'
import AdminSolicitudesDemo from './pages/admin/AdminSolicitudesDemo'
import AdminVinculacion from './pages/admin/AdminVinculacion'
import AdminAnuncios from './pages/admin/AdminAnuncios'
import AdminQuincenas from './pages/admin/AdminQuincenas'
import AdminSystemHealth from './pages/admin/AdminSystemHealth'
import AdminFeatureFlags from './pages/admin/AdminFeatureFlags'
import AdminImpersonacion from './pages/admin/AdminImpersonacion'
import AdminWebhooksGlobal from './pages/admin/AdminWebhooksGlobal'
import AdminDeducciones from './pages/admin/AdminDeducciones'
import AdminBulkExport from './pages/admin/AdminBulkExport'
import AdminSeguridadPoliticas from './pages/admin/AdminSeguridadPoliticas'
import AdminBiometrico from './pages/admin/AdminBiometrico'
import EmpleadoPortal from './pages/EmpleadoPortalV2'
import EmployeeKYC from './pages/EmployeeKYC'
import FindCompany from './pages/FindCompany'
import NotificationsPage from './pages/NotificationsPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import SupportPage from './pages/SupportPage'

import TestConnection from './pages/TestConnection'

function RootRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  const routeMap = {
    super_admin: '/admin',
    operador: '/operador',
    empresa_admin: '/panel',
    empresa_rrhh: '/panel',
    empresa_viewer: '/panel',
    empleado: '/empleado',
  }
  return <Navigate to={routeMap[user.role] || '/'} replace />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/login/biometric" element={<BiometricLogin />} />
      <Route path="/registro" element={<Register />} />
      <Route path="/dashboard" element={<RootRedirect />} />
      <Route path="/test" element={<TestConnection />} />

      <Route path="/panel" element={
        <ProtectedRoute roles={['empresa_admin', 'empresa_rrhh', 'empresa_viewer']}>
          <DashboardLayout />
        </ProtectedRoute>
      }>
        <Route index element={<DashboardRouter />} />
        <Route path="empleados" element={<Employees />} />
        <Route path="finanzas" element={<Finances />} />
        <Route path="integraciones" element={<Integrations />} />
        <Route path="soporte" element={<Support />} />
        <Route path="fondo" element={<FondoGarantia />} />
        <Route path="reportes" element={<Reportes />} />
        <Route path="notificaciones" element={<Notificaciones />} />
        <Route path="perfil" element={<PerfilEmpresa />} />
        <Route path="usuarios" element={<UsuariosInternos />} />
        <Route path="contrato" element={<Convenio />} />
        <Route path="departamentos" element={<Departamentos />} />
        <Route path="pagos" element={<MetodosPago />} />
        <Route path="auditoria" element={<Auditoria />} />
        <Route path="roles" element={<ConfiguracionRoles />} />
        <Route path="solicitudes" element={<Solicitudes />} />
        <Route path="solicitudes-vinculacion" element={<SolicitudesVinculacion />} />
        <Route path="reporte-nomina" element={<ReporteNomina />} />
        <Route path="kyc" element={<CompanyKYC />} />
      </Route>

      <Route path="/operador" element={
        <ProtectedRoute roles={['operador']}>
          <OperadorLayout />
        </ProtectedRoute>
      }>
        <Route index element={<OperadorHome />} />
        <Route path="solicitudes" element={<OperadorSolicitudes />} />
        <Route path="historial" element={<OperadorHistorial />} />
        <Route path="tickets" element={<OperadorTickets />} />
      </Route>

      <Route path="/empleado" element={
        <ProtectedRoute roles={['empleado']}>
          <OnboardingGuard requiredFor="employee">
            <EmpleadoPortal />
          </OnboardingGuard>
        </ProtectedRoute>
      } />

      <Route path="/kyc/empleado" element={
        <ProtectedRoute roles={['empleado']}>
          <EmployeeKYC />
        </ProtectedRoute>
      } />

      <Route path="/buscar-empresa" element={
        <ProtectedRoute roles={['empleado']}>
          <FindCompany />
        </ProtectedRoute>
      } />

      <Route path="/empleado/notificaciones" element={
        <ProtectedRoute roles={['empleado']}>
          <NotificationsPage />
        </ProtectedRoute>
      } />

      <Route path="/empleado/perfil" element={
        <ProtectedRoute roles={['empleado']}>
          <ProfilePage />
        </ProtectedRoute>
      } />

      <Route path="/empleado/configuracion" element={
        <ProtectedRoute roles={['empleado']}>
          <SettingsPage />
        </ProtectedRoute>
      } />

      <Route path="/empleado/soporte" element={
        <ProtectedRoute roles={['empleado']}>
          <SupportPage />
        </ProtectedRoute>
      } />

      <Route path="/admin" element={
        <ProtectedRoute roles={['super_admin']}>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<AdminHome />} />
        <Route path="metricas" element={<AdminMetricasNegocio />} />
        <Route path="reportes" element={<AdminReportesAvanzado />} />
        <Route path="transacciones" element={<AdminTransacciones />} />
        <Route path="finanzas" element={<AdminFinanzas />} />
        <Route path="empresas" element={<AdminEmpresas />} />
        <Route path="empleados" element={<AdminEmpleadosGlobal />} />
        <Route path="tickets" element={<AdminTickets />} />
        <Route path="fondos" element={<AdminFondosGarantia />} />
        <Route path="conciliacion" element={<AdminConciliacion />} />
        <Route path="quincenas" element={<AdminQuincenas />} />
        <Route path="notificaciones" element={<AdminNotificaciones />} />
        <Route path="anuncios" element={<AdminAnuncios />} />
        <Route path="vinculacion" element={<AdminVinculacion />} />
        <Route path="verificaciones" element={<AdminVerificaciones />} />
        <Route path="usuarios" element={<AdminUsuarios />} />
        <Route path="operadores" element={<AdminOperadores />} />
        <Route path="integraciones" element={<AdminIntegracionesGlobal />} />
        <Route path="webhooks" element={<AdminWebhooksGlobal />} />
        <Route path="pagos" element={<AdminMetodosPagoGlobal />} />
        <Route path="deducciones" element={<AdminDeducciones />} />
        <Route path="departamentos" element={<AdminDepartamentosGlobal />} />
        <Route path="seguridad" element={<AdminSeguridad />} />
        <Route path="seguridad-politicas" element={<AdminSeguridadPoliticas />} />
        <Route path="biometrico" element={<AdminBiometrico />} />
        <Route path="impersonacion" element={<AdminImpersonacion />} />
        <Route path="health" element={<AdminSystemHealth />} />
        <Route path="feature-flags" element={<AdminFeatureFlags />} />
        <Route path="export" element={<AdminBulkExport />} />
        <Route path="solicitudes-demo" element={<AdminSolicitudesDemo />} />
        <Route path="configuracion" element={<AdminConfig />} />
        <Route path="auditoria" element={<AdminAuditoria />} />
      </Route>
    </Routes>
  )
}

export default App
