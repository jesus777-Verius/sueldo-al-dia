import { AreaChart } from './Charts'

// Tarjeta de métrica con icono, valor, tendencia opcional y mini-gráfico opcional
export function StatCard({ icon, label, value, sub, trend, spark, accent = '#f97316', loading }) {
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #ffedd5',
      borderRadius: 16,
      padding: '1.1rem 1.25rem',
      boxShadow: '0 1px 3px rgba(249,115,22,0.06)',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      minWidth: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: 'linear-gradient(135deg, #ffedd5, #fed7aa)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span className="material-symbols-outlined" style={{ color: accent }}>{icon}</span>
        </div>
        {trend !== undefined && trend !== null && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 2,
            fontSize: '0.75rem', fontWeight: 700,
            color: trend >= 0 ? '#16a34a' : '#dc2626',
            background: trend >= 0 ? '#f0fdf4' : '#fef2f2',
            padding: '2px 8px', borderRadius: 999,
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: 15 }}>{trend >= 0 ? 'trending_up' : 'trending_down'}</span>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div>
        <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#431407', lineHeight: 1.1 }}>
          {loading ? '…' : value}
        </div>
        <div style={{ fontSize: '0.82rem', color: '#9a3412', marginTop: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: '0.72rem', color: '#c2410c', marginTop: 2 }}>{sub}</div>}
      </div>
      {spark && spark.length > 1 && (
        <div style={{ marginTop: 'auto', marginLeft: -4, marginRight: -4, marginBottom: -6 }}>
          <AreaChart data={spark.map((v) => ({ value: v }))} height={38} width={200} />
        </div>
      )}
    </div>
  )
}
