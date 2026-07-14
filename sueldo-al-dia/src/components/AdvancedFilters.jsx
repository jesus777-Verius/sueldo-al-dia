import { useState } from 'react'
import './AdvancedFilters.css'

function AdvancedFilters({ filters, onFilterChange, onClear }) {
  const [isExpanded, setIsExpanded] = useState(false)

  const handleChange = (field, value) => {
    onFilterChange({ ...filters, [field]: value })
  }

  const handleClear = () => {
    onClear()
    setIsExpanded(false)
  }

  const activeFiltersCount = Object.values(filters).filter(v => v && v !== '').length

  return (
    <div className="advanced-filters">
      <button 
        className="advanced-filters-toggle" 
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <span className="material-symbols-outlined">
          {isExpanded ? 'expand_less' : 'expand_more'}
        </span>
        Filtros avanzados
        {activeFiltersCount > 0 && (
          <span className="filter-badge">{activeFiltersCount}</span>
        )}
      </button>

      {isExpanded && (
        <div className="advanced-filters-panel">
          <div className="filters-grid">
            <div className="filter-field">
              <label>Nombre del empleado</label>
              <input
                type="text"
                placeholder="Buscar por nombre..."
                value={filters.name || ''}
                onChange={(e) => handleChange('name', e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label>Cédula</label>
              <input
                type="text"
                placeholder="Ej: V-12345678"
                value={filters.ci || ''}
                onChange={(e) => handleChange('ci', e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label>Empresa</label>
              <input
                type="text"
                placeholder="Buscar por empresa..."
                value={filters.company || ''}
                onChange={(e) => handleChange('company', e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label>Estado</label>
              <select
                value={filters.status || ''}
                onChange={(e) => handleChange('status', e.target.value)}
              >
                <option value="">Todos los estados</option>
                <option value="pendiente">Pendiente</option>
                <option value="aprobada">Aprobada</option>
                <option value="rechazada">Rechazada</option>
              </select>
            </div>

            <div className="filter-field">
              <label>Método de pago</label>
              <select
                value={filters.paymentMethod || ''}
                onChange={(e) => handleChange('paymentMethod', e.target.value)}
              >
                <option value="">Todos los métodos</option>
                <option value="PagoMovil">Pago Móvil</option>
                <option value="Transferencia">Transferencia</option>
                <option value="Zelle">Zelle</option>
              </select>
            </div>

            <div className="filter-field">
              <label>Monto mínimo</label>
              <input
                type="number"
                placeholder="$0.00"
                min="0"
                step="0.01"
                value={filters.minAmount || ''}
                onChange={(e) => handleChange('minAmount', e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label>Monto máximo</label>
              <input
                type="number"
                placeholder="$999999.99"
                min="0"
                step="0.01"
                value={filters.maxAmount || ''}
                onChange={(e) => handleChange('maxAmount', e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label>Fecha desde</label>
              <input
                type="date"
                value={filters.dateFrom || ''}
                onChange={(e) => handleChange('dateFrom', e.target.value)}
              />
            </div>

            <div className="filter-field">
              <label>Fecha hasta</label>
              <input
                type="date"
                value={filters.dateTo || ''}
                onChange={(e) => handleChange('dateTo', e.target.value)}
              />
            </div>
          </div>

          <div className="filters-actions">
            <button className="btn btn-outline" onClick={handleClear}>
              <span className="material-symbols-outlined" style={{ fontSize: '1rem', marginRight: '0.25rem' }}>
                clear_all
              </span>
              Limpiar filtros
            </button>
            <div className="filters-summary">
              {activeFiltersCount > 0 ? (
                <span>{activeFiltersCount} filtro(s) activo(s)</span>
              ) : (
                <span style={{ color: '#a8a29e' }}>Sin filtros aplicados</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdvancedFilters
