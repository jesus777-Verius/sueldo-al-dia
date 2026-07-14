# Sueldo al Día

## 📋 Descripción del Proyecto

**Sueldo al Día** es una plataforma integral de adelantos salariales que permite a las empresas ofrecer a sus empleados acceso instantáneo a su salario ya devengado, sin esperar a la fecha de pago tradicional. El sistema conecta empresas, operadores financieros y empleados en un ecosistema seguro y eficiente.

## 🎯 Problema que Resuelve

Muchos trabajadores enfrentan emergencias financieras antes de la fecha de pago y recurren a préstamos informales con altas tasas de interés. **Sueldo al Día** permite que los empleados accedan a su dinero ya ganado de manera inmediata, con una comisión mínima y transparente.

## 👥 Usuarios del Sistema

### 1. **Super Admin**
- Gestiona toda la plataforma
- Administra empresas registradas
- Configura operadores financieros
- Supervisa auditorías globales
- Configura parámetros de la plataforma

### 2. **Operador Financiero**
- Revisa y aprueba solicitudes de adelanto
- Gestiona transacciones pendientes
- Maneja tickets de soporte
- Visualiza historial de pagos

### 3. **Empresa (Admin/RRHH/Viewer)**
- **Empresa Admin**: Control total de la configuración
- **Empresa RRHH**: Gestión de empleados y nómina
- **Empresa Viewer**: Solo lectura de reportes
- Gestiona empleados y departamentos
- Configura límites de retiro
- Revisa reportes financieros
- Maneja fondo de garantía

### 4. **Empleado**
- Solicita adelantos salariales
- Consulta saldo disponible
- Visualiza historial de transacciones
- Configura métodos de pago

## 🏗️ Arquitectura del Sistema

### Backend
- **Framework**: Node.js + Express
- **Base de datos**: SQLite (Sequelize ORM)
- **Autenticación**: JWT (JSON Web Tokens)
- **Seguridad**: Helmet, bcryptjs, CORS

### Frontend
- **Framework**: React 19 + Vite
- **Routing**: React Router DOM v7
- **Estado**: Context API
- **HTTP Client**: Axios

## 📁 Estructura del Proyecto

```
├── backen/                      # Servidor Backend
│   ├── src/
│   │   ├── config/             # Configuraciones (DB, Auth)
│   │   ├── controllers/        # Lógica de negocio
│   │   ├── middleware/         # Autenticación y manejo de errores
│   │   ├── models/             # Modelos de base de datos
│   │   ├── routes/             # Definición de rutas API
│   │   ├── index.js            # Punto de entrada del servidor
│   │   └── seed.js             # Datos iniciales
│   ├── database.sqlite         # Base de datos SQLite
│   └── package.json
│
└── sueldo-al-dia/              # Cliente Frontend
    ├── src/
    │   ├── assets/             # Imágenes y recursos
    │   ├── components/         # Componentes reutilizables
    │   ├── context/            # Context API (AuthContext)
    │   ├── pages/              # Páginas de la aplicación
    │   │   ├── admin/          # Panel de Super Admin
    │   │   ├── dashboard/      # Panel de Empresa
    │   │   └── operador/       # Panel de Operador
    │   ├── services/           # API service (axios)
    │   ├── App.jsx             # Configuración de rutas
    │   └── main.jsx            # Punto de entrada
    └── package.json
```

## 🔑 Funcionalidades Principales

### Módulo 1: Conexión B2B (Empresa)
- ✅ Carga masiva de nómina (CSV/JSON)
- ✅ Gestión de empleados y departamentos
- ✅ Configuración de límites de retiro global
- ✅ Calculadora de saldo disponible en tiempo real
- ✅ Usuarios internos con roles diferenciados

### Módulo 2: Portal del Empleado
- ✅ Solicitud de adelanto salarial
- ✅ Visualización de saldo disponible
- ✅ Historial de transacciones
- ✅ Configuración de métodos de pago (PagoMóvil, Transferencia)

### Módulo 3: Esquema Financiero
- ✅ Fondo de garantía por empresa
- ✅ Cálculo automático de comisiones ($1.50 fijo)
- ✅ Reporte de deducciones quincenal
- ✅ Estado de cuenta en tiempo real
- ✅ Conciliación con nómina final

### Módulo 4: Operaciones y Soporte
- ✅ Panel de operador para aprobar/rechazar adelantos
- ✅ Sistema de tickets de soporte
- ✅ Historial de todas las transacciones
- ✅ Gestión de solicitudes pendientes

### Módulo 5: Auditoría y Reportes
- ✅ Registro de todas las acciones del sistema
- ✅ Reportes financieros descargables (PDF/Excel)
- ✅ Métricas y KPIs en tiempo real
- ✅ Trazabilidad completa de operaciones

### Módulo 6: Integraciones
- ✅ API REST para integración con sistemas de nómina
- ✅ Webhooks para notificaciones
- ✅ Sincronización automática de datos
- ✅ Sistema de logs de sincronización

## 💰 Modelo de Comisión

```
Monto Solicitado - Comisión Fija = Monto Enviado
     $85.00      -     $1.50      =    $83.50
```

- **Comisión fija**: $1.50 por transacción
- **Deducción**: Se descuenta del salario quincenal del empleado
- **Sin cargos ocultos**: Transparencia total

## 📊 Fórmula de Cálculo de Disponible

```
Disponible = (Sueldo Mensual ÷ 2 ÷ 15) × Días Trabajados × %Límite

Ejemplo:
Sueldo: $1,200
Días trabajados: 12
Límite: 40%

Disponible = ($1,200 ÷ 2 ÷ 15) × 12 × 0.40
           = $40 × 12 × 0.40
           = $192.00
```

## 🗄️ Modelos de Base de Datos

### Principales Entidades

- **User**: Usuarios del sistema (Admin, Operador, Empresa, Empleado)
- **Company**: Empresas registradas
- **Employee**: Empleados de las empresas
- **Department**: Departamentos organizacionales
- **Transaction**: Transacciones de adelanto
- **GuaranteeFund**: Fondo de garantía por empresa
- **Notification**: Notificaciones del sistema
- **Ticket**: Tickets de soporte
- **AuditLog**: Registro de auditoría
- **PaymentMethod**: Métodos de pago
- **Integration**: Integraciones con sistemas externos
- **DeductionReport**: Reportes de deducciones

## 🔐 Roles y Permisos

| Rol | Permisos |
|-----|----------|
| **super_admin** | Acceso total a la plataforma |
| **operador** | Gestión de transacciones y tickets |
| **empresa_admin** | Configuración completa de la empresa |
| **empresa_rrhh** | Gestión de empleados y reportes |
| **empresa_viewer** | Solo lectura de reportes |
| **empleado** | Solicitud de adelantos y consulta de saldo |

## 🚀 Instalación y Configuración

### Requisitos Previos
- Node.js v18 o superior
- npm o yarn

### Backend

```bash
cd backen

# Instalar dependencias
npm install

# Crear datos de prueba
npm run seed

# Iniciar servidor de desarrollo
npm run dev
```

El servidor estará disponible en `http://localhost:4000`

### Frontend

```bash
cd sueldo-al-dia

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

## 🧪 Credenciales de Prueba

### Super Admin
- **Email**: admin@sueldoaldia.com
- **Password**: admin123

### Operador
- **Email**: operador@sueldoaldia.com
- **Password**: admin123

### Empresa (Admin)
- **Email**: carlos@abccorp.com
- **Password**: admin123

### Empresa (RRHH)
- **Email**: maria@abccorp.com
- **Password**: admin123

## 📡 API Endpoints

### Autenticación
```
POST   /api/auth/login          # Iniciar sesión
POST   /api/auth/register       # Registrar empresa
GET    /api/auth/profile        # Obtener perfil
PUT    /api/auth/profile        # Actualizar perfil
```

### Empleados
```
GET    /api/companies/:id/employees              # Listar empleados
POST   /api/companies/:id/employees              # Crear empleado
POST   /api/companies/:id/employees/bulk         # Carga masiva
GET    /api/companies/:id/employees/:empId       # Detalle empleado
PUT    /api/companies/:id/employees/:empId       # Actualizar empleado
GET    /api/companies/:id/employees/:empId/calculate  # Calcular disponible
```

### Finanzas
```
GET    /api/companies/:id/finances/account-statement  # Estado de cuenta
GET    /api/companies/:id/finances/deductions         # Deducciones
GET    /api/companies/:id/finances/transactions       # Transacciones
POST   /api/companies/:id/finances/reports/generate   # Generar reporte
```

### Transacciones
```
GET    /api/transactions/pending       # Solicitudes pendientes (Operador)
POST   /api/transactions               # Crear solicitud
PUT    /api/transactions/:id/pay       # Aprobar adelanto
PUT    /api/transactions/:id/reject    # Rechazar adelanto
```

### Admin
```
GET    /api/admin/companies            # Listar empresas
GET    /api/admin/operators            # Listar operadores
GET    /api/admin/statistics           # Estadísticas globales
GET    /api/admin/audit                # Logs de auditoría
```

## 🎨 Diseño de UI/UX

### Características del Diseño
- **Dashboard modular**: KPIs y métricas visuales
- **Diseño responsive**: Adaptable a móvil y desktop
- **Paleta de colores**:
  - Verde: Éxito, adelantos, saldos positivos
  - Azul: Información, datos neutrales
  - Naranja: Advertencias, límites
  - Rojo: Errores, rechazos
- **Iconos**: Material Symbols Outlined
- **Tipografía**: Sistema nativo (system-ui)

## 📈 Flujo de Trabajo

### 1. Registro de Empresa
1. Empresa se registra en la plataforma
2. Super Admin aprueba la solicitud
3. Empresa configura su perfil y fondo de garantía

### 2. Carga de Empleados
1. Empresa carga nómina (manual o CSV/JSON)
2. Sistema calcula saldo disponible para cada empleado
3. Empleados reciben acceso al portal

### 3. Solicitud de Adelanto
1. Empleado solicita adelanto desde el portal
2. Sistema valida saldo disponible
3. Operador revisa y aprueba la solicitud
4. Fondo de garantía se compromete
5. Dinero se transfiere al empleado

### 4. Cierre Quincenal
1. Sistema genera reporte de deducciones
2. Empresa descarga el reporte
3. Empresa descuenta adelantos del pago final
4. Fondo de garantía se libera

## 🔧 Variables de Entorno

### Backend (.env)
```env
PORT=4000
JWT_SECRET=sueldo-al-dia-secret-key-2026
JWT_EXPIRES_IN=24h
DB_DIALECT=sqlite
DB_STORAGE=./database.sqlite
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:4000/api
```

## 🚧 Estado del Desarrollo

### ✅ Completado
- Arquitectura backend completa
- Modelos de base de datos
- Sistema de autenticación
- APIs principales (empleados, finanzas, transacciones)
- Estructura frontend
- Componentes de UI básicos
- Sistema de rutas por rol

### 🔄 En Progreso
- Conexión backend ↔ frontend
- Corrección de mapeo de datos (snake_case ↔ camelCase)
- Pruebas de integración

### 📝 Pendiente
- Integración con pasarelas de pago reales
- Sistema de notificaciones (email, SMS)
- Generación de PDF/Excel
- Procesamiento de archivos CSV/JSON
- Webhooks funcionales
- Tests unitarios y E2E
- Documentación de API (Swagger)

## 🛠️ Tecnologías Utilizadas

### Backend
- **express** ^5.2.1 - Framework web
- **sequelize** ^6.37.8 - ORM
- **sqlite3** ^6.0.1 - Base de datos
- **jsonwebtoken** ^9.0.3 - Autenticación
- **bcryptjs** ^3.0.3 - Hash de contraseñas
- **helmet** ^8.2.0 - Seguridad HTTP
- **cors** ^2.8.6 - Cross-Origin Resource Sharing
- **morgan** ^1.11.0 - Logger HTTP

### Frontend
- **react** ^19.2.6 - Librería UI
- **react-router-dom** ^7.17.0 - Enrutamiento
- **axios** ^1.17.0 - Cliente HTTP
- **vite** ^8.0.12 - Build tool

## 📄 Licencia

Este proyecto es privado y confidencial.

## 👨‍💻 Autor

Desarrollado para revolucionar el acceso a adelantos salariales en Venezuela.

---

**Versión**: 1.0.0  
**Última actualización**: Junio 2026