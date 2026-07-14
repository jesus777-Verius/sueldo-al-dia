// Componentes de gráficos SVG sin dependencias externas. Tema blanco/anaranjado.
const ORANGE = '#f97316'
const ORANGE_LIGHT = '#fed7aa'
const ORANGE_SOFT = '#ffedd5'
const BROWN = '#9a3412'
const PALETTE = ['#f97316', '#fb923c', '#fdba74', '#ea580c', '#c2410c', '#fed7aa']

// ── Gráfico de barras (una o dos series) ──────────────────────────────
export function BarChart({ data, keys = ['value'], labels = {}, height = 200, formatY = (v) => v, formatValue }) {
  if (!data || data.length === 0) {
    return <EmptyChart height={height} text="Sin datos para mostrar" />
  }
  const max = Math.max(...data.flatMap((d) => keys.map((k) => Number(d[k]) || 0)), 1)
  const colors = [ORANGE, ORANGE_LIGHT]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height, padding: '8px 0' }}>
        {data.map((d, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%' }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 3, width: '100%', justifyContent: 'center' }}>
              {keys.map((k, ki) => {
                const val = Number(d[k]) || 0
                const h = max > 0 ? (val / max) * 100 : 0
                return (
                  <div key={k} title={`${labels[k] || k}: ${formatValue ? formatValue(val) : val}`}
                    style={{
                      width: keys.length > 1 ? '38%' : '62%',
                      height: `${Math.max(h, val > 0 ? 3 : 0)}%`,
                      minHeight: val > 0 ? 4 : 0,
                      background: ki === 0 ? `linear-gradient(to top, ${ORANGE}, #fb923c)` : `linear-gradient(to top, ${ORANGE_LIGHT}, ${ORANGE_SOFT})`,
                      borderRadius: '6px 6px 0 0',
                      transition: 'height .4s ease',
                    }} />
                )
              })}
            </div>
            <span style={{ fontSize: '0.72rem', color: BROWN, marginTop: 6, fontWeight: 600 }}>{d.label || d.month || d.name}</span>
          </div>
        ))}
      </div>
      {keys.length > 1 && (
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 4 }}>
          {keys.map((k, ki) => (
            <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', color: BROWN }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: ki === 0 ? ORANGE : ORANGE_LIGHT }} />
              {labels[k] || k}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Donut / anillo de distribución ────────────────────────────────────
export function DonutChart({ data, size = 170, thickness = 26, centerLabel, centerValue }) {
  const total = data.reduce((s, d) => s + (Number(d.value) || 0), 0)
  if (total === 0) return <EmptyChart height={size} text="Sin datos" />
  const r = (size - thickness) / 2
  const cx = size / 2
  const cy = size / 2
  const circ = 2 * Math.PI * r
  let offset = 0

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={ORANGE_SOFT} strokeWidth={thickness} />
        {data.map((d, i) => {
          const val = Number(d.value) || 0
          const frac = val / total
          const dash = frac * circ
          const seg = (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none"
              stroke={d.color || PALETTE[i % PALETTE.length]} strokeWidth={thickness}
              strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={-offset}
              strokeLinecap="butt" />
          )
          offset += dash
          return seg
        })}
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 130 }}>
        {(centerValue !== undefined) && (
          <div style={{ marginBottom: 4 }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#431407' }}>{centerValue}</div>
            <div style={{ fontSize: '0.75rem', color: BROWN }}>{centerLabel}</div>
          </div>
        )}
        {data.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem' }}>
            <span style={{ width: 11, height: 11, borderRadius: 3, background: d.color || PALETTE[i % PALETTE.length], flexShrink: 0 }} />
            <span style={{ color: BROWN, flex: 1 }}>{d.label}</span>
            <span style={{ color: '#431407', fontWeight: 700 }}>{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Área/línea con relleno (tendencia) ────────────────────────────────
export function AreaChart({ data, valueKey = 'value', height = 70, width = 240, formatValue }) {
  const vals = data.map((d) => Number(d[valueKey]) || 0)
  if (vals.length === 0 || Math.max(...vals) === 0) return <EmptyChart height={height} text="" />
  const max = Math.max(...vals, 1)
  const min = Math.min(...vals, 0)
  const range = max - min || 1
  const stepX = width / Math.max(vals.length - 1, 1)
  const points = vals.map((v, i) => [i * stepX, height - ((v - min) / range) * (height - 8) - 4])
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={ORANGE} stopOpacity="0.35" />
          <stop offset="100%" stopColor={ORANGE} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#areaGrad)" />
      <path d={linePath} fill="none" stroke={ORANGE} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="2.5" fill="#fff" stroke={ORANGE} strokeWidth="1.5" />
      ))}
    </svg>
  )
}

// ── Barra de progreso horizontal ──────────────────────────────────────
export function ProgressBar({ value, max = 100, color = ORANGE, height = 8, showTrack = true }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0)
  return (
    <div style={{ width: '100%', height, background: showTrack ? ORANGE_SOFT : 'transparent', borderRadius: 999, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: `linear-gradient(90deg, ${color}, #fb923c)`, borderRadius: 999, transition: 'width .5s ease' }} />
    </div>
  )
}

// ── Anillo de medidor (gauge) para un solo porcentaje ─────────────────
export function GaugeRing({ value, size = 120, thickness = 12, label, color = ORANGE }) {
  const r = (size - thickness) / 2
  const cx = size / 2
  const circ = 2 * Math.PI * r
  const dash = (Math.min(100, value) / 100) * circ
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={ORANGE_SOFT} strokeWidth={thickness} />
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={color} strokeWidth={thickness}
          strokeDasharray={`${dash} ${circ - dash}`} strokeLinecap="round" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#431407' }}>{value}%</span>
        {label && <span style={{ fontSize: '0.68rem', color: BROWN, textAlign: 'center', maxWidth: size - 20 }}>{label}</span>}
      </div>
    </div>
  )
}

function EmptyChart({ height, text }) {
  return (
    <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c2410c', fontSize: '0.85rem', flexDirection: 'column', gap: 6 }}>
      <span className="material-symbols-outlined" style={{ color: '#fdba74', fontSize: '2rem' }}>bar_chart</span>
      {text}
    </div>
  )
}
