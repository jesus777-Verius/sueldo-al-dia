// Componentes de gráficos simples usando solo SVG (sin dependencias externas)

// Gráfico de línea simple
export function LineChart({ data, width = 500, height = 200, color = '#3b82f6', label = '', showPercentage = false }) {
  if (!data || data.length === 0) return null
  
  const padding = 40
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2
  
  const maxValue = Math.max(...data.map(d => d.value), 1)
  const minValue = 0
  
  const points = data.map((d, i) => {
    const x = padding + (i / (data.length - 1)) * chartWidth
    const y = padding + chartHeight - ((d.value - minValue) / (maxValue - minValue)) * chartHeight
    return { x, y, value: d.value, label: d.label }
  })
  
  const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaData = `${pathData} L ${points[points.length - 1].x} ${height - padding} L ${padding} ${height - padding} Z`
  
  return (
    <svg width={width} height={height} style={{ maxWidth: '100%', height: 'auto' }}>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
        const y = padding + chartHeight * (1 - ratio)
        return (
          <g key={i}>
            <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#ffedd5" strokeWidth="1" />
            <text x={padding - 10} y={y + 4} textAnchor="end" fontSize="10" fill="#78716c">
              {Math.round(maxValue * ratio)}{showPercentage ? '%' : ''}
            </text>
          </g>
        )
      })}
      
      {/* Area bajo la línea */}
      <path d={areaData} fill={color} fillOpacity="0.15" />
      
      {/* Línea */}
      <path d={pathData} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      
      {/* Puntos */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="5" fill={color} />
          <title>{p.label}: {p.value}{showPercentage ? '%' : ''}</title>
        </g>
      ))}
      
      {/* Etiquetas del eje X */}
      {points.map((p, i) => (
        <text key={i} x={p.x} y={height - padding + 20} textAnchor="middle" fontSize="11" fill="#78716c">
          {p.label}
        </text>
      ))}
      
      {/* Leyenda */}
      {label && (
        <text x={width / 2} y={20} textAnchor="middle" fontSize="12" fill="#431407" fontWeight="600">
          {label}
        </text>
      )}
    </svg>
  )
}

// Gráfico de barras simple
export function BarChart({ data, width = 500, height = 200, color = '#f97316', label = '' }) {
  if (!data || data.length === 0) return null
  
  const padding = 40
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2
  
  const maxValue = Math.max(...data.map(d => d.value), 1)
  const barWidth = chartWidth / data.length * 0.7
  const barGap = chartWidth / data.length * 0.3
  
  return (
    <svg width={width} height={height} style={{ maxWidth: '100%', height: 'auto' }}>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
        const y = padding + chartHeight * (1 - ratio)
        return (
          <g key={i}>
            <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#ffedd5" strokeWidth="1" />
            <text x={padding - 10} y={y + 4} textAnchor="end" fontSize="10" fill="#78716c">
              ${Math.round(maxValue * ratio)}
            </text>
          </g>
        )
      })}
      
      {/* Barras */}
      {data.map((d, i) => {
        const x = padding + i * (barWidth + barGap) + barGap / 2
        const barHeight = (d.value / maxValue) * chartHeight
        const y = padding + chartHeight - barHeight
        
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              fill={color}
              rx="6"
            >
              <title>{d.label}: ${d.value.toFixed(2)}</title>
            </rect>
            <text x={x + barWidth / 2} y={height - padding + 20} textAnchor="middle" fontSize="11" fill="#78716c">
              {d.label}
            </text>
          </g>
        )
      })}
      
      {/* Leyenda */}
      {label && (
        <text x={width / 2} y={20} textAnchor="middle" fontSize="12" fill="#431407" fontWeight="600">
          {label}
        </text>
      )}
    </svg>
  )
}

// Gráfico de área apilada
export function StackedAreaChart({ data, width = 500, height = 200, series = [], label = '' }) {
  if (!data || data.length === 0 || series.length === 0) return null
  
  const padding = 40
  const chartWidth = width - padding * 2
  const chartHeight = height - padding * 2
  
  // Calcular valores máximos apilados
  const stackedData = data.map((d, i) => {
    let cumulative = 0
    const values = {}
    series.forEach(s => {
      const value = d[s.key] || 0
      cumulative += value
      values[s.key] = { value, cumulative }
    })
    return { label: d.label, values, total: cumulative }
  })
  
  const maxValue = Math.max(...stackedData.map(d => d.total), 1)
  
  const getX = (i) => padding + (i / (data.length - 1)) * chartWidth
  const getY = (value) => padding + chartHeight - (value / maxValue) * chartHeight
  
  return (
    <svg width={width} height={height} style={{ maxWidth: '100%', height: 'auto' }}>
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
        const y = padding + chartHeight * (1 - ratio)
        return (
          <g key={i}>
            <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#ffedd5" strokeWidth="1" />
            <text x={padding - 10} y={y + 4} textAnchor="end" fontSize="10" fill="#78716c">
              {Math.round(maxValue * ratio)}
            </text>
          </g>
        )
      })}
      
      {/* Áreas apiladas (de abajo hacia arriba) */}
      {series.slice().reverse().map((s, seriesIndex) => {
        const points = stackedData.map((d, i) => ({
          x: getX(i),
          yTop: getY(d.values[s.key].cumulative),
          yBottom: getY(d.values[s.key].cumulative - d.values[s.key].value)
        }))
        
        const topPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yTop}`).join(' ')
        const bottomPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yBottom}`).join(' ')
        const areaPath = `${topPath} ${bottomPath.split(' ').reverse().join(' ')} Z`
        
        return (
          <g key={s.key}>
            <path d={areaPath} fill={s.color} fillOpacity="0.7" />
            <path d={topPath} fill="none" stroke={s.color} strokeWidth="2" />
          </g>
        )
      })}
      
      {/* Etiquetas del eje X */}
      {stackedData.map((d, i) => (
        <text key={i} x={getX(i)} y={height - padding + 20} textAnchor="middle" fontSize="11" fill="#78716c">
          {d.label}
        </text>
      ))}
      
      {/* Leyenda */}
      <g>
        {series.map((s, i) => (
          <g key={s.key} transform={`translate(${padding + i * 100}, ${height - 10})`}>
            <rect x="0" y="-8" width="12" height="12" fill={s.color} rx="2" />
            <text x="18" y="2" fontSize="11" fill="#78716c">{s.label}</text>
          </g>
        ))}
      </g>
    </svg>
  )
}
