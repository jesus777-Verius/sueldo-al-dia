import { useState, useEffect } from 'react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { printDocument } from '../../utils/printDocument'

const fmtMoney = (v) => `$${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Convenio() {
  const { user } = useAuth()
  const [company, setCompany] = useState(null)
  const [fund, setFund] = useState(null)
  const [uploadedDoc, setUploadedDoc] = useState('')
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    api.get('/companies/me')
      .then(r => setCompany(r.data))
      .catch(err => setLoadError(err.response?.data?.error || 'No se pudo cargar el perfil de la empresa'))
    if (user?.companyId) {
      api.get(`/companies/${user.companyId}/fund`)
        .then(r => setFund(r.data))
        .catch(() => {})
    }
  }, [user?.companyId])

  const companyName = company?.businessName || company?.commercialName || 'Su Empresa'
  const rif = company?.rif || '—'
  const fundMin = fund?.minimumRequired ?? fund?.minimo ?? 10000
  const fundBalance = fund?.currentBalance ?? fund?.balance ?? 0
  const year = new Date().getFullYear()

  const terms = [
    ['Comisión por transacción', fmtMoney(1.5) + ' USD', 'receipt_long'],
    ['Límite máximo de retiro', '40% de la quincena devengada', 'percent'],
    ['Frecuencia de liquidación', 'Quincenal', 'calendar_month'],
    ['Fondo de garantía mínimo', fmtMoney(fundMin) + ' USD', 'savings'],
    ['Método de disbursement', 'Pago Móvil / Transferencia', 'swap_horiz'],
  ]

  // Genera el contrato completo como PDF real (vía impresión del navegador)
  const generateContract = () => {
    const body = `
      <h2>1. Partes del convenio</h2>
      <p>El presente contrato de servicios se celebra entre <strong>SueldoAlDía</strong> (en adelante "la Plataforma") y <strong>${companyName}</strong>, RIF <strong>${rif}</strong> (en adelante "la Empresa").</p>

      <h2>2. Objeto del servicio</h2>
      <p>La Plataforma proveerá a la Empresa un sistema de adelantos de salario devengado para sus empleados, permitiendo el acceso anticipado a su remuneración ya trabajada antes de la fecha de pago quincenal, mediante Pago Móvil o transferencia bancaria.</p>

      <h2>3. Términos comerciales</h2>
      <table>
        <thead><tr><th>Término</th><th>Valor acordado</th></tr></thead>
        <tbody>
          ${terms.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}
        </tbody>
      </table>

      <h2>4. Fondo de garantía</h2>
      <p>La Empresa mantendrá un fondo de garantía con un saldo mínimo de <strong>${fmtMoney(fundMin)} USD</strong> que respaldará los adelantos otorgados a sus empleados. Saldo actual del fondo: <strong>${fmtMoney(fundBalance)} USD</strong>. La Plataforma no procesará adelantos que excedan el saldo disponible del fondo.</p>

      <h2>5. Modelo de comisión</h2>
      <p>Por cada adelanto procesado, la Empresa reconocerá a la Plataforma una comisión fija de <strong>${fmtMoney(1.5)} USD</strong>, sin intereses ni cargos ocultos. Las comisiones se consolidan en el reporte de deducciones quincenal.</p>

      <h2>6. Liquidación y conciliación</h2>
      <p>Al cierre de cada quincena, la Plataforma generará un reporte de deducciones que la Empresa aplicará sobre la nómina final de sus empleados. Una vez conciliados los adelantos, el monto comprometido del fondo de garantía se libera automáticamente.</p>

      <h2>7. Vigencia</h2>
      <div class="kv"><span>Inicio del convenio</span><strong>01 de enero, ${year}</strong></div>
      <div class="kv"><span>Vigencia actual</span><strong>31 de diciembre, ${year}</strong></div>
      <div class="kv"><span>Renovación automática</span><strong>Sí — cada 12 meses</strong></div>
      <div class="kv"><span>Próxima renovación</span><strong>01 de enero, ${year + 1}</strong></div>

      <div class="signatures">
        <div class="sig"><div class="sig-line">Por la Plataforma<br/>SueldoAlDía</div></div>
        <div class="sig"><div class="sig-line">Por la Empresa<br/>${companyName}</div></div>
      </div>
    `
    printDocument(`Contrato de Servicios — ${companyName}`, body)
  }

  const generateAnnex = () => {
    const body = `
      <h2>Anexo A — Términos de comisión</h2>
      <p>Este anexo forma parte integral del contrato de servicios entre SueldoAlDía y <strong>${companyName}</strong>.</p>
      <table>
        <thead><tr><th>Concepto</th><th>Detalle</th></tr></thead>
        <tbody>
          <tr><td>Comisión por transacción</td><td>${fmtMoney(1.5)} USD (fija)</td></tr>
          <tr><td>Intereses</td><td>0% — la Plataforma no cobra intereses</td></tr>
          <tr><td>Cargos por apertura</td><td>Sin costo</td></tr>
          <tr><td>Cargos por mantenimiento</td><td>Sin costo</td></tr>
          <tr><td>Facturación</td><td>Quincenal, consolidada en el reporte de deducciones</td></tr>
        </tbody>
      </table>
      <p>La comisión se descuenta del monto solicitado por el empleado: <strong>Monto solicitado − ${fmtMoney(1.5)} = Monto recibido</strong>.</p>
    `
    printDocument(`Anexo A — Términos de comisión — ${companyName}`, body)
  }

  const generatePrivacy = () => {
    const body = `
      <h2>Política de privacidad y protección de datos</h2>
      <p>SueldoAlDía trata los datos personales de los empleados de <strong>${companyName}</strong> con las siguientes garantías:</p>
      <h2>Datos que recopilamos</h2>
      <p>Nombre, cédula, teléfono, salario y días trabajados, únicamente para el cálculo del salario disponible y el procesamiento de adelantos.</p>
      <h2>Uso de los datos</h2>
      <p>Los datos se utilizan exclusivamente para la prestación del servicio de adelantos. No se comparten con terceros con fines comerciales.</p>
      <h2>Seguridad</h2>
      <p>La información se protege mediante cifrado de contraseñas, autenticación con tokens, verificación en dos pasos opcional (2FA) y registro de auditoría de cada operación.</p>
      <h2>Derechos del titular</h2>
      <p>El empleado puede solicitar el acceso, rectificación o eliminación de sus datos a través de la empresa o del soporte de la Plataforma.</p>
    `
    printDocument(`Política de privacidad — ${companyName}`, body)
  }

  const documentos = [
    { title: 'Contrato de servicios SueldoAlDía', desc: 'Documento maestro del convenio', icon: 'description', color: 'linear-gradient(135deg, #f97316, #fb923c)', action: generateContract },
    { title: 'Anexo A — Términos de comisión', desc: 'Detalle del modelo de comisión', icon: 'article', color: 'linear-gradient(135deg, #ea580c, #f97316)', action: generateAnnex },
    { title: 'Política de privacidad y datos', desc: 'Protección de datos de empleados', icon: 'policy', color: 'linear-gradient(135deg, #fb923c, #fdba74)', action: generatePrivacy },
  ]

  const handleUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadedDoc(file.name)
    e.target.value = ''
  }

  return (
    <div>
      <div className="dash-page-header">
        <div>
          <h1>Convenio y Contrato</h1>
          <p className="dash-page-sub">Términos comerciales, condiciones del servicio y documentación legal</p>
        </div>
        <div className="dash-header-actions">
          <button className="btn btn-primary btn-sm" onClick={generateContract}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>picture_as_pdf</span>
            Descargar contrato
          </button>
        </div>
      </div>

      {loadError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '0.75rem 1rem', borderRadius: 10, fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>{loadError}</div>}

      {/* ── KPIs reales ── */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)' }}>
            <span className="material-symbols-outlined" style={{ color: '#059669' }}>verified</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">Vigente</span>
            <span className="kpi-label">Estado del convenio</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>payments</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{fmtMoney(1.5)}</span>
            <span className="kpi-label">Comisión por transacción</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #ffedd5, #fed7aa)' }}>
            <span className="material-symbols-outlined" style={{ color: '#ea580c' }}>percent</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">40%</span>
            <span className="kpi-label">Límite máximo de retiro</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)' }}>
            <span className="material-symbols-outlined" style={{ color: '#d97706' }}>savings</span>
          </div>
          <div className="kpi-info">
            <span className="kpi-value">{fmtMoney(fundMin)}</span>
            <span className="kpi-label">Fondo de garantía mínimo</span>
          </div>
        </div>
      </div>

      <div className="dash-two-col">
        {/* ── Datos del convenio ── */}
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Estado del convenio</h2>
            <span className="convenio-badge active">
              <span className="material-symbols-outlined">check_circle</span>
              Convenio activo
            </span>
          </div>
          <div style={{ padding: '0.5rem 0' }}>
            <div className="kv-row"><span>Empresa</span><strong>{companyName}</strong></div>
            <div className="kv-row"><span>RIF</span><strong>{rif}</strong></div>
            <div className="kv-row"><span>Inicio del convenio</span><strong>01 de enero, {year}</strong></div>
            <div className="kv-row"><span>Vigencia actual</span><strong>31 de diciembre, {year}</strong></div>
            <div className="kv-row"><span>Renovación automática</span><strong>Sí — cada 12 meses</strong></div>
            <div className="kv-row" style={{ borderBottom: 'none' }}><span>Próxima renovación</span><strong>01 de enero, {year + 1}</strong></div>
          </div>
        </div>

        {/* ── Términos comerciales ── */}
        <div className="dash-card">
          <div className="dash-card-header">
            <h2>Términos comerciales</h2>
          </div>
          <div className="terms-list">
            {terms.map(([k, v, icon]) => (
              <div className="term-item" key={k}>
                <div className="term-left">
                  <span className="material-symbols-outlined term-icon">{icon}</span>
                  <span>{k}</span>
                </div>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Documentos legales (PDF reales) ── */}
      <div className="dash-card">
        <div className="dash-card-header">
          <h2>Documentos legales</h2>
          <label className="btn btn-sm btn-outline" style={{ cursor: 'pointer' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>upload</span>
            Subir documento
            <input type="file" style={{ display: 'none' }} onChange={handleUpload} />
          </label>
        </div>
        {uploadedDoc && (
          <p className="dash-card-desc" style={{ marginTop: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 4 }}>check_circle</span>
            Documento seleccionado: <strong>{uploadedDoc}</strong>
          </p>
        )}
        <div className="docs-list">
          {documentos.map((d) => (
            <div className="doc-item" key={d.title}>
              <div className="doc-icon-wrap" style={{ background: d.color }}>
                <span className="material-symbols-outlined">{d.icon}</span>
              </div>
              <div className="doc-info">
                <strong>{d.title}</strong>
                <span><span className="doc-badge pdf">PDF</span> {d.desc}</span>
              </div>
              <button className="btn btn-sm btn-primary" onClick={d.action}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>download</span>
                Generar
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Convenio
