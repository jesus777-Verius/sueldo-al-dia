import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

function TestConnection() {
  const { user } = useAuth()
  const [testResults, setTestResults] = useState({
    health: null,
    employees: null,
    departments: null,
    finances: null
  })
  const [loading, setLoading] = useState(false)

  const runTests = async () => {
    setLoading(true)
    const results = {}

    try {
      // Test 1: Health check
      const healthResponse = await api.get('/auth/profile')
      results.health = { success: true, data: healthResponse.data }
    } catch (error) {
      results.health = { success: false, error: error.message }
    }

    if (user?.companyId) {
      try {
        // Test 2: Employees
        const employeesResponse = await api.get(`/companies/${user.companyId}/employees`)
        results.employees = { success: true, count: employeesResponse.data.length }
      } catch (error) {
        results.employees = { success: false, error: error.message }
      }

      try {
        // Test 3: Departments  
        const deptResponse = await api.get(`/companies/${user.companyId}/departments`)
        results.departments = { success: true, count: deptResponse.data.length }
      } catch (error) {
        results.departments = { success: false, error: error.message }
      }

      try {
        // Test 4: Finances
        const financeResponse = await api.get(`/companies/${user.companyId}/finances/account-statement`)
        results.finances = { success: true, data: financeResponse.data }
      } catch (error) {
        results.finances = { success: false, error: error.message }
      }
    }

    setTestResults(results)
    setLoading(false)
  }

  useEffect(() => {
    if (user) {
      runTests()
    }
  }, [user])

  if (!user) {
    return (
      <div style={{ padding: 20 }}>
        <h2>Test de Conexión - No autenticado</h2>
        <p>Debes iniciar sesión para probar las conexiones</p>
      </div>
    )
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Test de Conexión Backend ↔ Frontend</h2>
      <p>Usuario: {user.name} ({user.email})</p>
      <p>Rol: {user.role}</p>
      <p>Empresa ID: {user.companyId}</p>
      
      <button onClick={runTests} disabled={loading} style={{ marginBottom: 20, padding: '10px 20px' }}>
        {loading ? 'Ejecutando...' : 'Ejecutar Tests'}
      </button>

      <div style={{ display: 'grid', gap: 20 }}>
        <div style={{ border: '1px solid #ccc', padding: 15, borderRadius: 5 }}>
          <h3>✅ Perfil de Usuario</h3>
          {testResults.health ? (
            <div>
              <p>Estado: <span style={{ color: testResults.health.success ? 'green' : 'red' }}>
                {testResults.health.success ? 'ÉXITO' : 'ERROR'}
              </span></p>
              {testResults.health.success ? (
                <pre>{JSON.stringify(testResults.health.data, null, 2)}</pre>
              ) : (
                <p style={{ color: 'red' }}>{testResults.health.error}</p>
              )}
            </div>
          ) : (
            <p>Esperando...</p>
          )}
        </div>

        <div style={{ border: '1px solid #ccc', padding: 15, borderRadius: 5 }}>
          <h3>👥 Empleados</h3>
          {testResults.employees ? (
            <div>
              <p>Estado: <span style={{ color: testResults.employees.success ? 'green' : 'red' }}>
                {testResults.employees.success ? 'ÉXITO' : 'ERROR'}
              </span></p>
              {testResults.employees.success ? (
                <p>Empleados encontrados: {testResults.employees.count}</p>
              ) : (
                <p style={{ color: 'red' }}>{testResults.employees.error}</p>
              )}
            </div>
          ) : (
            <p>Esperando...</p>
          )}
        </div>

        <div style={{ border: '1px solid #ccc', padding: 15, borderRadius: 5 }}>
          <h3>🏢 Departamentos</h3>
          {testResults.departments ? (
            <div>
              <p>Estado: <span style={{ color: testResults.departments.success ? 'green' : 'red' }}>
                {testResults.departments.success ? 'ÉXITO' : 'ERROR'}
              </span></p>
              {testResults.departments.success ? (
                <p>Departamentos encontrados: {testResults.departments.count}</p>
              ) : (
                <p style={{ color: 'red' }}>{testResults.departments.error}</p>
              )}
            </div>
          ) : (
            <p>Esperando...</p>
          )}
        </div>

        <div style={{ border: '1px solid #ccc', padding: 15, borderRadius: 5 }}>
          <h3>💰 Finanzas</h3>
          {testResults.finances ? (
            <div>
              <p>Estado: <span style={{ color: testResults.finances.success ? 'green' : 'red' }}>
                {testResults.finances.success ? 'ÉXITO' : 'ERROR'}
              </span></p>
              {testResults.finances.success ? (
                <div>
                  <p>Datos de finanzas cargados correctamente</p>
                  <details>
                    <summary>Ver datos</summary>
                    <pre>{JSON.stringify(testResults.finances.data, null, 2)}</pre>
                  </details>
                </div>
              ) : (
                <p style={{ color: 'red' }}>{testResults.finances.error}</p>
              )}
            </div>
          ) : (
            <p>Esperando...</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default TestConnection