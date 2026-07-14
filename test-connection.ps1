# Test de conexión Backend ↔ Frontend
Write-Host "=== Test de Conexión Sueldo al Día ===" -ForegroundColor Green

# Test 1: Health Check
Write-Host "`n1. Probando Health Check..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:4000/api/health" -Method GET
    Write-Host "   ✅ Health Check: OK" -ForegroundColor Green
    Write-Host "   Timestamp: $($health.timestamp)"
} catch {
    Write-Host "   ❌ Health Check: ERROR" -ForegroundColor Red
    Write-Host "   $($_.Exception.Message)"
}

# Test 2: Login
Write-Host "`n2. Probando Login..." -ForegroundColor Yellow
try {
    $loginBody = @{
        email = "carlos@abccorp.com"
        password = "admin123"
    } | ConvertTo-Json

    $loginResponse = Invoke-RestMethod -Uri "http://localhost:4000/api/auth/login" -Method POST -ContentType "application/json" -Body $loginBody
    $token = $loginResponse.token
    $user = $loginResponse.user
    
    Write-Host "   ✅ Login: OK" -ForegroundColor Green
    Write-Host "   Usuario: $($user.name)"
    Write-Host "   Rol: $($user.role)" 
    Write-Host "   Company ID: $($user.companyId)"
    
    $headers = @{ Authorization = "Bearer $token" }
    
} catch {
    Write-Host "   ❌ Login: ERROR" -ForegroundColor Red
    Write-Host "   $($_.Exception.Message)"
    exit 1
}

# Test 3: Employees
Write-Host "`n3. Probando Empleados..." -ForegroundColor Yellow
try {
    $employees = Invoke-RestMethod -Uri "http://localhost:4000/api/companies/$($user.companyId)/employees" -Method GET -Headers $headers
    Write-Host "   ✅ Empleados: OK" -ForegroundColor Green
    Write-Host "   Total empleados: $($employees.Length)"
    foreach ($emp in $employees) {
        Write-Host "     - $($emp.name) ($($emp.ci))"
    }
} catch {
    Write-Host "   ❌ Empleados: ERROR" -ForegroundColor Red
    Write-Host "   $($_.Exception.Message)"
}

# Test 4: Departments  
Write-Host "`n4. Probando Departamentos..." -ForegroundColor Yellow
try {
    $departments = Invoke-RestMethod -Uri "http://localhost:4000/api/companies/$($user.companyId)/departments" -Method GET -Headers $headers
    Write-Host "   ✅ Departamentos: OK" -ForegroundColor Green
    Write-Host "   Total departamentos: $($departments.Length)"
    foreach ($dept in $departments) {
        Write-Host "     - $($dept.name)"
    }
} catch {
    Write-Host "   ❌ Departamentos: ERROR" -ForegroundColor Red  
    Write-Host "   $($_.Exception.Message)"
}

# Test 5: Finances
Write-Host "`n5. Probando Finanzas..." -ForegroundColor Yellow
try {
    $finances = Invoke-RestMethod -Uri "http://localhost:4000/api/companies/$($user.companyId)/finances/account-statement" -Method GET -Headers $headers
    Write-Host "   ✅ Finanzas: OK" -ForegroundColor Green
    Write-Host "   Adelantos actuales: `$$($finances.summary.adelantosActuales)"
    Write-Host "   Comisiones generadas: `$$($finances.summary.comisionesGeneradas)"
    Write-Host "   Saldo disponible: `$$($finances.statement.saldoDisponible)"
} catch {
    Write-Host "   ❌ Finanzas: ERROR" -ForegroundColor Red
    Write-Host "   $($_.Exception.Message)"
}

# Test 6: Transactions
Write-Host "`n6. Probando Transacciones..." -ForegroundColor Yellow
try {
    $transactions = Invoke-RestMethod -Uri "http://localhost:4000/api/companies/$($user.companyId)/finances/transactions" -Method GET -Headers $headers
    Write-Host "   ✅ Transacciones: OK" -ForegroundColor Green
    Write-Host "   Total transacciones: $($transactions.Length)"
    foreach ($tx in $transactions) {
        Write-Host "     - $($tx.name): `$$($tx.monto) ($($tx.estado))"
    }
} catch {
    Write-Host "   ❌ Transacciones: ERROR" -ForegroundColor Red
    Write-Host "   $($_.Exception.Message)"
}

Write-Host "`n=== Test Completado ===" -ForegroundColor Green