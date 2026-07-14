import { useState, useEffect } from 'react'
import api from '../services/api'

const card = {
  background: '#fff',
  border: '1px solid #ffedd5',
  borderRadius: 16,
  padding: '1.5rem',
  boxShadow: '0 1px 3px rgba(249, 115, 22, 0.08)',
}

const inputStyle = {
  width: '100%',
  padding: '0.65rem 0.85rem',
  border: '1px solid #fed7aa',
  borderRadius: 10,
  fontSize: '0.9rem',
  outline: 'none',
  background: '#fff',
}

const btnPrimary = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  background: 'linear-gradient(135deg, #f97316, #fb923c)',
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '0.65rem 1.1rem',
  fontWeight: 600,
  fontSize: '0.9rem',
  cursor: 'pointer',
}

const btnOutline = {
  ...btnPrimary,
  background: '#fff',
  color: '#f97316',
  border: '1.5px solid #f97316',
}

const msgOk = { color: '#16a34a', fontSize: '0.85rem', fontWeight: 600, margin: '0.5rem 0 0' }
const msgErr = { color: '#dc2626', fontSize: '0.85rem', fontWeight: 600, margin: '0.5rem 0 0' }

const icon = (name, size = 20) => (
  <span className="material-symbols-outlined" style={{ color: '#f97316', fontSize: size, verticalAlign: 'middle' }}>
    {name}
  </span>
)

// Panel de seguridad compartido: cambio de contraseña + verificación en dos pasos (2FA)
function SecurityPanel() {
  // Cambio de contraseña
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' })
  const [pwdMsg, setPwdMsg] = useState(null)
  const [pwdLoading, setPwdLoading] = useState(false)

  // 2FA
  const [twoFA, setTwoFA] = useState({ enabled: false, loading: true })
  const [setup, setSetup] = useState(null) // { qr, secret }
  const [code, setCode] = useState('')
  const [disablePwd, setDisablePwd] = useState('')
  const [showDisable, setShowDisable] = useState(false)
  const [faMsg, setFaMsg] = useState(null)
  const [faLoading, setFaLoading] = useState(false)

  useEffect(() => {
    api.get('/auth/profile')
      .then(r => setTwoFA({ enabled: !!r.data.twoFactorEnabled, loading: false }))
      .catch(() => setTwoFA({ enabled: false, loading: false }))
  }, [])

  const handleChangePassword = (e) => {
    e.preventDefault()
    setPwdMsg(null)
    if (pwd.next !== pwd.confirm) {
      setPwdMsg({ ok: false, text: 'La confirmación no coincide con la nueva contraseña' })
      return
    }
    setPwdLoading(true)
    api.put('/auth/change-password', { currentPassword: pwd.current, newPassword: pwd.next })
      .then(() => {
        setPwdMsg({ ok: true, text: 'Contraseña actualizada correctamente' })
        setPwd({ current: '', next: '', confirm: '' })
      })
      .catch(err => setPwdMsg({ ok: false, text: err.response?.data?.error || 'Error al cambiar la contraseña' }))
      .finally(() => setPwdLoading(false))
  }

  const startSetup = () => {
    setFaMsg(null)
    setFaLoading(true)
    api.post('/auth/2fa/setup')
      .then(r => setSetup({ qr: r.data.qr, secret: r.data.secret }))
      .catch(err => setFaMsg({ ok: false, text: err.response?.data?.error || 'Error al generar el código QR' }))
      .finally(() => setFaLoading(false))
  }

  const verifyCode = (e) => {
    e.preventDefault()
    setFaMsg(null)
    setFaLoading(true)
    api.post('/auth/2fa/verify', { code })
      .then(() => {
        setTwoFA({ enabled: true, loading: false })
        setSetup(null)
        setCode('')
        setFaMsg({ ok: true, text: 'Verificación en dos pasos activada' })
      })
      .catch(err => setFaMsg({ ok: false, text: err.response?.data?.error || 'Código incorrecto' }))
      .finally(() => setFaLoading(false))
  }

  const disable2FA = (e) => {
    e.preventDefault()
    setFaMsg(null)
    setFaLoading(true)
    api.post('/auth/2fa/disable', { password: disablePwd })
      .then(() => {
        setTwoFA({ enabled: false, loading: false })
        setShowDisable(false)
        setDisablePwd('')
        setFaMsg({ ok: true, text: 'Verificación en dos pasos desactivada' })
      })
      .catch(err => setFaMsg({ ok: false, text: err.response?.data?.error || 'Contraseña incorrecta' }))
      .finally(() => setFaLoading(false))
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
      {/* Cambio de contraseña */}
      <div style={card}>
        <h3 style={{ margin: '0 0 0.35rem', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.05rem', color: '#431407' }}>
          {icon('lock_reset')} Cambiar contraseña
        </h3>
        <p style={{ margin: '0 0 1rem', fontSize: '0.83rem', color: '#9a3412' }}>
          Usa una contraseña de al menos 6 caracteres.
        </p>
        <form onSubmit={handleChangePassword} style={{ display: 'grid', gap: '0.7rem' }}>
          <input type="password" placeholder="Contraseña actual" style={inputStyle} value={pwd.current} onChange={e => setPwd({ ...pwd, current: e.target.value })} required />
          <input type="password" placeholder="Nueva contraseña" style={inputStyle} value={pwd.next} onChange={e => setPwd({ ...pwd, next: e.target.value })} required minLength={6} />
          <input type="password" placeholder="Confirmar nueva contraseña" style={inputStyle} value={pwd.confirm} onChange={e => setPwd({ ...pwd, confirm: e.target.value })} required minLength={6} />
          <div>
            <button type="submit" style={btnPrimary} disabled={pwdLoading}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>save</span>
              {pwdLoading ? 'Guardando...' : 'Actualizar contraseña'}
            </button>
          </div>
          {pwdMsg && <p style={pwdMsg.ok ? msgOk : msgErr}>{pwdMsg.text}</p>}
        </form>
      </div>

      {/* 2FA */}
      <div style={card}>
        <h3 style={{ margin: '0 0 0.35rem', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.05rem', color: '#431407' }}>
          {icon('verified_user')} Verificación en dos pasos (2FA)
        </h3>
        <p style={{ margin: '0 0 1rem', fontSize: '0.83rem', color: '#9a3412' }}>
          Protege tu cuenta con Google Authenticator o una app similar.
        </p>

        {twoFA.loading ? (
          <p style={{ color: '#9a3412', fontSize: '0.85rem' }}>Cargando...</p>
        ) : setup ? (
          <form onSubmit={verifyCode} style={{ display: 'grid', gap: '0.7rem', justifyItems: 'start' }}>
            <img src={setup.qr} alt="Código QR 2FA" style={{ width: 170, height: 170, border: '1px solid #fed7aa', borderRadius: 12, justifySelf: 'center' }} />
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#9a3412', wordBreak: 'break-all' }}>
              Escanea el QR o ingresa la clave manual: <strong>{setup.secret}</strong>
            </p>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Código de 6 dígitos"
              style={{ ...inputStyle, letterSpacing: 3, textAlign: 'center', fontWeight: 700 }}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" style={btnPrimary} disabled={faLoading || code.length !== 6}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>check_circle</span>
                {faLoading ? 'Verificando...' : 'Verificar y activar'}
              </button>
              <button type="button" style={btnOutline} onClick={() => { setSetup(null); setCode('') }}>Cancelar</button>
            </div>
          </form>
        ) : twoFA.enabled ? (
          showDisable ? (
            <form onSubmit={disable2FA} style={{ display: 'grid', gap: '0.7rem' }}>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#16a34a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#16a34a' }}>check_circle</span>
                2FA activo en tu cuenta
              </p>
              <input type="password" placeholder="Confirma tu contraseña para desactivar" style={inputStyle} value={disablePwd} onChange={e => setDisablePwd(e.target.value)} required />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" style={{ ...btnPrimary, background: '#dc2626' }} disabled={faLoading}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>remove_moderator</span>
                  {faLoading ? 'Desactivando...' : 'Desactivar 2FA'}
                </button>
                <button type="button" style={btnOutline} onClick={() => { setShowDisable(false); setDisablePwd('') }}>Cancelar</button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'grid', gap: '0.7rem', justifyItems: 'start' }}>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#16a34a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#16a34a' }}>check_circle</span>
                2FA activo en tu cuenta
              </p>
              <button type="button" style={btnOutline} onClick={() => setShowDisable(true)}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>settings</span>
                Gestionar
              </button>
            </div>
          )
        ) : (
          <button type="button" style={btnPrimary} onClick={startSetup} disabled={faLoading}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>qr_code_2</span>
            {faLoading ? 'Generando...' : 'Activar 2FA'}
          </button>
        )}
        {faMsg && <p style={faMsg.ok ? msgOk : msgErr}>{faMsg.text}</p>}
      </div>
    </div>
  )
}

export default SecurityPanel
