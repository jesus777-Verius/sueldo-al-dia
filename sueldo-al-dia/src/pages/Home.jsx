import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

function Home() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [contact, setContact] = useState({ nombre: '', email: '', empresa: '', cargo: '', mensaje: '' })
  const [contactSent, setContactSent] = useState(false)
  const [contactError, setContactError] = useState('')
  const [contactLoading, setContactLoading] = useState(false)

  const handleContactChange = (e) => setContact({ ...contact, [e.target.name]: e.target.value })

  const handleContactSubmit = async (e) => {
    e.preventDefault()
    setContactError('')
    setContactLoading(true)
    try {
      await api.post('/public/contact', contact)
      setContactSent(true)
      setContact({ nombre: '', email: '', empresa: '', cargo: '', mensaje: '' })
    } catch (err) {
      setContactError(err.response?.data?.error || 'No se pudo enviar la solicitud, intenta de nuevo')
    } finally {
      setContactLoading(false)
    }
  }

  return (
    <>
      {/* Navbar */}
      <nav className="navbar">
        <div className="container nav-container">
          <a href="/" className="logo">
            <div className="logo-brand">
              <div className="logo-icon">L</div>
              <div className="logo-text">
                <span className="logo-title">LENYN</span>
                <span className="logo-subtitle">Adelanto de Nómina</span>
              </div>
            </div>
          </a>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menú">
            <span className={`bar ${menuOpen ? 'open' : ''}`}></span>
            <span className={`bar ${menuOpen ? 'open' : ''}`}></span>
            <span className={`bar ${menuOpen ? 'open' : ''}`}></span>
          </button>
          <ul className={`nav-links ${menuOpen ? 'active' : ''}`}>
            <li><a href="#problema"><span className="material-symbols-outlined nav-icon">info</span>Problema</a></li>
            <li><a href="#solucion"><span className="material-symbols-outlined nav-icon">lightbulb</span>Solución</a></li>
            <li><a href="#beneficios"><span className="material-symbols-outlined nav-icon">stars</span>Beneficios</a></li>
            <li><a href="#servicios"><span className="material-symbols-outlined nav-icon">design_services</span>Servicios</a></li>
            <li><a href="#clientes"><span className="material-symbols-outlined nav-icon">group</span>Clientes</a></li>
            <li><Link to="/login" className="nav-btn-outline"><span className="material-symbols-outlined nav-icon">login</span>Iniciar sesión</Link></li>
            <li><Link to="/registro" className="nav-btn-solid"><span className="material-symbols-outlined nav-icon">person_add</span>Registrarse</Link></li>
          </ul>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <div className="container hero-content">
          <div className="hero-badge">
            Adelanto de nómina bajo demanda
          </div>
          <h1 className="hero-title">
            Acceso inmediato a tu salario,<br />cuando más lo necesitas
          </h1>
          <p className="hero-subtitle">
            Eliminamos el desfase entre quincenas para los trabajadores, ofreciendo liquidez inmediata mediante integración B2B con tu empresa.
          </p>
          <div className="hero-buttons">
            <a href="#contacto" className="btn btn-primary btn-lg">
              <span className="material-symbols-outlined btn-icon">calendar_month</span>
              Solicita una demostración
            </a>
            <Link to="/registro" className="btn btn-outline btn-lg">
              <span className="material-symbols-outlined btn-icon">person_add</span>
              Crear cuenta gratuita
            </Link>
          </div>
        </div>
        <div className="hero-bg"></div>
        <div className="hero-shape"></div>
      </section>

      {/* Problema y Solución */}
      <section id="problema" className="section problem-solution">
        <div className="container">
          <div className="split-grid">
            <div className="split-card problem-card">
              <div className="split-icon-wrap">
                <span className="material-symbols-outlined split-icon">warning</span>
              </div>
              <h2 className="card-label">El Problema</h2>
              <p>
                Los trabajadores asalariados enfrentan dificultades financieras entre sus fechas de pago (quincenas) debido a gastos diarios imprevistos o necesarios, como transporte, alimentación y emergencias. Sin acceso a su salario devengado, muchos recurren a préstamos informales con intereses <strong>leoninos</strong> que agravan su situación.
              </p>
              <div className="split-stats">
                <div className="split-stat">
                  <span className="stat-num">78%</span>
                  <span className="stat-desc">de trabajadores ha tenido un gasto imprevisto entre quincenas</span>
                </div>
              </div>
            </div>
            <div className="split-card solution-card">
              <div className="split-icon-wrap sol">
                <span className="material-symbols-outlined split-icon">check_circle</span>
              </div>
              <h2 className="card-label">La Solución</h2>
              <p>
                Un sistema que permite a los empleados acceder a su salario correspondiente a los días ya trabajados antes de la fecha oficial de pago, recibiendo los fondos de forma <strong>instantánea</strong> mediante Pago Móvil. Sin papeleos, sin esperas, sin intereses.
              </p>
              <div className="split-features">
                <div className="split-feat">
                  <span className="material-symbols-outlined check-icon">verified</span>
                  Sin papeleos
                </div>
                <div className="split-feat">
                  <span className="material-symbols-outlined check-icon">verified</span>
                  Sin esperas
                </div>
                <div className="split-feat">
                  <span className="material-symbols-outlined check-icon">verified</span>
                  Sin intereses
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Beneficios Clave */}
      <section id="beneficios" className="section beneficios">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Beneficios</span>
            <h2 className="section-title">Beneficios Clave</h2>
            <p className="section-desc">Diseñado para empresas que quieren cuidar el bolsillo de sus empleados</p>
          </div>
          <div className="beneficios-grid">
            <div className="beneficio-card">
              <div className="beneficio-icon bg-orange">
                <span className="material-symbols-outlined ben-icon">api</span>
              </div>
              <h3>Integración sin fricción</h3>
              <p>
                Conexión B2B directa con los sistemas de recursos humanos de tu empresa. Implementación rápida, sin procesos manuales ni interrupciones.
              </p>
              <div className="beneficio-link">
                <span className="material-symbols-outlined">arrow_forward</span>
              </div>
            </div>
            <div className="beneficio-card">
              <div className="beneficio-icon bg-green">
                <span className="material-symbols-outlined ben-icon">account_balance</span>
              </div>
              <h3>Bienestar financiero</h3>
              <p>
                Se evitan préstamos informales peligrosos y altos intereses. Nuestro modelo aplica un <strong>costo fijo bajo por transacción</strong>, sin intereses ocultos.
              </p>
              <div className="beneficio-link">
                <span className="material-symbols-outlined">arrow_forward</span>
              </div>
            </div>
            <div className="beneficio-card">
              <div className="beneficio-icon bg-purple">
                <span className="material-symbols-outlined ben-icon">flash_on</span>
              </div>
              <h3>Liquidez inmediata</h3>
              <p>
                Los trabajadores acceden a su dinero devengado al instante a través de Pago Móvil, disponible 24/7, cuando realmente lo necesitan.
              </p>
              <div className="beneficio-link">
                <span className="material-symbols-outlined">arrow_forward</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="section how-it-works">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Proceso</span>
            <h2 className="section-title">¿Cómo funciona?</h2>
            <p className="section-desc">En tres pasos simples, tus empleados acceden a su salario devengado al instante</p>
          </div>
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-num">1</div>
              <div className="step-icon-wrap">
                <span className="material-symbols-outlined step-icon">sync</span>
              </div>
              <h3>Conecta tu empresa</h3>
              <p>
                Integras tu sistema de RRHH con LENYN mediante nuestra API o subiendo un archivo CSV/JSON con la nómina de tus empleados, sus salarios y días trabajados.
              </p>
            </div>
            <div className="step-connector">
              <span className="material-symbols-outlined">arrow_forward</span>
            </div>
            <div className="step-card">
              <div className="step-num">2</div>
              <div className="step-icon-wrap green">
                <span className="material-symbols-outlined step-icon">phone_android</span>
              </div>
              <h3>El empleado solicita</h3>
              <p>
                Desde su teléfono, el trabajador ingresa a la plataforma, ve su saldo disponible calculado en tiempo real y solicita el monto que necesita. La validación es automática.
              </p>
            </div>
            <div className="step-connector">
              <span className="material-symbols-outlined">arrow_forward</span>
            </div>
            <div className="step-card">
              <div className="step-num">3</div>
              <div className="step-icon-wrap purple">
                <span className="material-symbols-outlined step-icon">payments</span>
              </div>
              <h3>Recibe al instante</h3>
              <p>
                El dinero llega vía Pago Móvil en cuestión de segundos. La plataforma valida cada transacción, y al cierre de quincena se genera un reporte de deducciones para la empresa.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Servicios */}
      <section id="servicios" className="section roles">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Servicios</span>
            <h2 className="section-title">Lo que ofrecemos</h2>
            <p className="section-desc">Servicios pensados para que pagar y cobrar la nómina sea simple</p>
          </div>
          <div className="roles-grid">
            <div className="role-card">
              <div className="role-icon-wrap">
                <span className="material-symbols-outlined role-icon">upload_file</span>
              </div>
              <h3>Gestión de nómina</h3>
              <p>
                Registra a tus trabajadores de forma manual o con carga masiva (CSV/JSON). Organiza departamentos, límites de retiro y reportes de deducción quincenal.
              </p>
            </div>
            <div className="role-card">
              <div className="role-icon-wrap op">
                <span className="material-symbols-outlined role-icon">bolt</span>
              </div>
              <h3>Adelantos salariales</h3>
              <p>
                Tus empleados acceden a su salario ya devengado en cualquier momento, con una comisión fija transparente y pago inmediato vía Pago Móvil o transferencia.
              </p>
            </div>
            <div className="role-card">
              <div className="role-icon-wrap ad">
                <span className="material-symbols-outlined role-icon">shield</span>
              </div>
              <h3>Fondo de garantía y reportes</h3>
              <p>
                Cada empresa cuenta con un fondo de garantía que respalda los adelantos, estado de cuenta en tiempo real y conciliación automática con la nómina final.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Nuestros clientes */}
      <section id="clientes" className="section roles">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Clientes</span>
            <h2 className="section-title">Nuestros dos tipos de cliente</h2>
            <p className="section-desc">Una plataforma, dos experiencias: la empresa que paga y el empleado que cobra</p>
          </div>
          <div className="clients-grid">
            <div className="client-card">
              <div className="client-icon-wrap">
                <span className="material-symbols-outlined client-icon">apartment</span>
              </div>
              <h3>Usuario Empresa</h3>
              <p>
                Registra tu empresa, carga tu nómina y ofrece a tus trabajadores el beneficio de cobrar su sueldo al día. Controla límites, departamentos, fondo de garantía y descarga el reporte de deducciones cada quincena.
              </p>
              <ul className="client-feats">
                <li><span className="material-symbols-outlined p-check">check</span>Registro de empleados y departamentos</li>
                <li><span className="material-symbols-outlined p-check">check</span>Límites de retiro configurables</li>
                <li><span className="material-symbols-outlined p-check">check</span>Reportes y estado de cuenta en tiempo real</li>
              </ul>
              <Link to="/registro" className="btn btn-primary">
                <span className="material-symbols-outlined btn-icon">apartment</span>
                Registra tu empresa
              </Link>
            </div>
            <div className="client-card">
              <div className="client-icon-wrap emp">
                <span className="material-symbols-outlined client-icon">person</span>
              </div>
              <h3>Usuario Empleado</h3>
              <p>
                Si tu empresa está afiliada, ya tienes acceso. Consulta cuánto has ganado hasta hoy, solicita un adelanto de tu salario devengado y recíbelo al instante en tu Pago Móvil.
              </p>
              <ul className="client-feats">
                <li><span className="material-symbols-outlined p-check">check</span>Saldo disponible calculado al día</li>
                <li><span className="material-symbols-outlined p-check">check</span>Retiros inmediatos 24/7</li>
                <li><span className="material-symbols-outlined p-check">check</span>Historial y métodos de pago</li>
              </ul>
              <Link to="/login" className="btn btn-outline">
                <span className="material-symbols-outlined btn-icon">login</span>
                Accede a tu portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Modelo económico destacado */}
      <section className="section highlight">
        <div className="container highlight-content">
          <div className="highlight-badge">
            <span className="material-symbols-outlined">savings</span>
            Modelo justo
          </div>
          <h2>Modelo Económico Justo</h2>
          <p>
            Aplicamos un <strong>costo fijo bajo por transacción</strong>, en lugar de cobrar intereses altos ("leoninos"). Nuestro objetivo es prevenir que el trabajador recurra a préstamos informales riesgosos, promoviendo su bienestar financiero real.
          </p>
          <div className="highlight-stats">
            <div className="hstat">
              <span className="hstat-num">$1.50</span>
              <span className="hstat-label">Comisión fija<br/>por transacción</span>
            </div>
            <div className="hstat-divider"></div>
            <div className="hstat">
              <span className="hstat-num">0%</span>
              <span className="hstat-label">Intereses<br/>leoninos</span>
            </div>
            <div className="hstat-divider"></div>
            <div className="hstat">
              <span className="hstat-num">100%</span>
              <span className="hstat-label">Bienestar<br/>financiero</span>
            </div>
          </div>
        </div>
      </section>

      {/* Precios */}
      <section id="precios" className="section pricing">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Precios</span>
            <h2 className="section-title">Planes para tu empresa</h2>
            <p className="section-desc">Un modelo transparente y justo. Sin letras pequeñas ni costos ocultos.</p>
          </div>
          <div className="pricing-grid">
            <div className="pricing-card">
              <div className="pricing-badge">Para empezar</div>
              <h3>Básico</h3>
              <div className="pricing-amount">
                <span className="p-currency">$</span>
                <span className="p-value">1.50</span>
                <span className="p-period">/transacción</span>
              </div>
              <p className="pricing-desc">Perfecto para pequeñas empresas que quieren iniciar con el beneficio.</p>
              <ul className="pricing-feats">
                <li><span className="material-symbols-outlined p-check">check</span>Hasta 50 empleados</li>
                <li><span className="material-symbols-outlined p-check">check</span>Carga manual de nómina</li>
                <li><span className="material-symbols-outlined p-check">check</span>Reportes quincenales</li>
                <li><span className="material-symbols-outlined p-check">check</span>Soporte por email</li>
              </ul>
              <a href="#contacto" className="btn btn-outline pricing-btn">Solicitar</a>
            </div>
            <div className="pricing-card featured">
              <div className="pricing-badge hot">Más popular</div>
              <h3>Profesional</h3>
              <div className="pricing-amount">
                <span className="p-currency">$</span>
                <span className="p-value">1.00</span>
                <span className="p-period">/transacción</span>
              </div>
              <p className="pricing-desc">Para empresas en crecimiento con necesidades de integración avanzada.</p>
              <ul className="pricing-feats">
                <li><span className="material-symbols-outlined p-check">check</span>Hasta 200 empleados</li>
                <li><span className="material-symbols-outlined p-check">check</span>Sincronización API automática</li>
                <li><span className="material-symbols-outlined p-check">check</span>Reportes personalizados</li>
                <li><span className="material-symbols-outlined p-check">check</span>Soporte prioritario 24/7</li>
                <li><span className="material-symbols-outlined p-check">check</span>Panel de control avanzado</li>
              </ul>
              <a href="#contacto" className="btn btn-primary pricing-btn">Solicitar</a>
            </div>
            <div className="pricing-card">
              <div className="pricing-badge">Para grandes</div>
              <h3>Empresarial</h3>
              <div className="pricing-amount">
                <span className="p-currency">$</span>
                <span className="p-value">0.75</span>
                <span className="p-period">/transacción</span>
              </div>
              <p className="pricing-desc">Solución personalizada para grandes volúmenes de empleados y transacciones.</p>
              <ul className="pricing-feats">
                <li><span className="material-symbols-outlined p-check">check</span>Empleados ilimitados</li>
                <li><span className="material-symbols-outlined p-check">check</span>Integración API dedicada</li>
                <li><span className="material-symbols-outlined p-check">check</span>Reportes avanzados + auditoría</li>
                <li><span className="material-symbols-outlined p-check">check</span>Gerente de cuenta asignado</li>
                <li><span className="material-symbols-outlined p-check">check</span>SLA de 99.9% disponibilidad</li>
                <li><span className="material-symbols-outlined p-check">check</span>Onboarding personalizado</li>
              </ul>
              <a href="#contacto" className="btn btn-outline pricing-btn">Contactar</a>
            </div>
          </div>
        </div>
      </section>

      {/* Contacto / Demo */}
      <section id="contacto" className="section contacto">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Contacto</span>
            <h2 className="section-title">Solicita una demostración</h2>
            <p className="section-desc">Cuéntanos sobre tu empresa y te mostraremos cómo LENYN puede integrarse con tus sistemas de RRHH.</p>
          </div>
          <div className="contacto-wrapper">
            <div className="contacto-info">
              <div className="cinfo-item">
                <span className="material-symbols-outlined cinfo-icon">mail</span>
                <div>
                  <strong>Email</strong>
                  <p>hola@lenyn.com</p>
                </div>
              </div>
              <div className="cinfo-item">
                <span className="material-symbols-outlined cinfo-icon">phone</span>
                <div>
                  <strong>Teléfono</strong>
                  <p>+58 424-1234567</p>
                </div>
              </div>
              <div className="cinfo-item">
                <span className="material-symbols-outlined cinfo-icon">schedule</span>
                <div>
                  <strong>Respuesta</strong>
                  <p>En menos de 24 horas</p>
                </div>
              </div>
            </div>
            <form className="contacto-form" onSubmit={handleContactSubmit}>
              <div className="form-row">
                <input type="text" name="nombre" placeholder="Nombre completo" value={contact.nombre} onChange={handleContactChange} required />
                <input type="email" name="email" placeholder="Correo corporativo" value={contact.email} onChange={handleContactChange} required />
              </div>
              <div className="form-row">
                <input type="text" name="empresa" placeholder="Empresa" value={contact.empresa} onChange={handleContactChange} required />
                <input type="text" name="cargo" placeholder="Cargo" value={contact.cargo} onChange={handleContactChange} required />
              </div>
              <textarea name="mensaje" placeholder="¿Cuántos empleados tiene tu empresa?" rows="3" value={contact.mensaje} onChange={handleContactChange}></textarea>
              {contactSent && (
                <p style={{ color: '#16a34a', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>check_circle</span>
                  Gracias, recibimos tu solicitud. Te contactaremos pronto.
                </p>
              )}
              {contactError && (
                <p style={{ color: '#dc2626', fontWeight: 600, margin: 0 }}>{contactError}</p>
              )}
              <button type="submit" className="btn btn-primary btn-lg" disabled={contactLoading}>
                <span className="material-symbols-outlined btn-icon">send</span>
                {contactLoading ? 'Enviando...' : 'Enviar solicitud'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-content">
          <div className="footer-brand">
            <a href="/" className="logo">
              <div className="logo-brand">
                <div className="logo-icon">L</div>
                <div className="logo-text">
                  <span className="logo-title">LENYN</span>
                  <span className="logo-subtitle">Adelanto de Nómina</span>
                </div>
              </div>
            </a>
            <p>Acceso inmediato a tu salario, cuando más lo necesitas. Transformamos la relación entre empresas y trabajadores con liquidez instantánea.</p>
            <div className="footer-social">
              <a href="#" aria-label="LinkedIn"><span className="material-symbols-outlined">linkedin</span></a>
              <a href="#" aria-label="Twitter"><span className="material-symbols-outlined">X</span></a>
              <a href="#" aria-label="Instagram"><span className="material-symbols-outlined">photo_camera</span></a>
              <a href="#" aria-label="YouTube"><span className="material-symbols-outlined">play_circle</span></a>
            </div>
          </div>
          <div className="footer-links">
            <div className="footer-col">
              <h4>Producto</h4>
              <a href="#problema"><span className="material-symbols-outlined f-icon">chevron_right</span>¿Cómo funciona?</a>
              <a href="#beneficios"><span className="material-symbols-outlined f-icon">chevron_right</span>Beneficios</a>
              <a href="#servicios"><span className="material-symbols-outlined f-icon">chevron_right</span>Servicios</a>
              <a href="#clientes"><span className="material-symbols-outlined f-icon">chevron_right</span>Clientes</a>
            </div>
            <div className="footer-col">
              <h4>Empresa</h4>
              <a href="#contacto"><span className="material-symbols-outlined f-icon">chevron_right</span>Contacto</a>
              <a href="#"><span className="material-symbols-outlined f-icon">chevron_right</span>Términos de servicio</a>
              <a href="#"><span className="material-symbols-outlined f-icon">chevron_right</span>Política de privacidad</a>
              <a href="#"><span className="material-symbols-outlined f-icon">chevron_right</span>Seguridad</a>
            </div>
            <div className="footer-col">
              <h4>Redes</h4>
              <a href="#"><span className="material-symbols-outlined f-icon">chevron_right</span>LinkedIn</a>
              <a href="#"><span className="material-symbols-outlined f-icon">chevron_right</span>Twitter / X</a>
              <a href="#"><span className="material-symbols-outlined f-icon">chevron_right</span>Instagram</a>
              <a href="#"><span className="material-symbols-outlined f-icon">chevron_right</span>YouTube</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="container">
            <p>&copy; {new Date().getFullYear()} LENYN. Todos los derechos reservados. Hecho con <span className="material-symbols-outlined" style={{ color: '#f97316', fontSize: 14, verticalAlign: 'middle' }}>favorite</span> para trabajadores latinoamericanos.</p>
          </div>
        </div>
      </footer>
    </>
  )
}

export default Home
