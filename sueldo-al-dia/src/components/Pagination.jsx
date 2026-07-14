import './Pagination.css'

function Pagination({ 
  currentPage, 
  totalItems, 
  itemsPerPage, 
  onPageChange, 
  onItemsPerPageChange 
}) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems)

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      onPageChange(newPage)
    }
  }

  const handleItemsPerPageChange = (e) => {
    const newLimit = parseInt(e.target.value)
    onItemsPerPageChange(newLimit)
    // Ajustar página actual si es necesario
    const newTotalPages = Math.ceil(totalItems / newLimit)
    if (currentPage > newTotalPages) {
      onPageChange(newTotalPages || 1)
    }
  }

  // Genera los números de página a mostrar
  const getPageNumbers = () => {
    const pages = []
    const maxButtons = 5 // Máximo de botones de página a mostrar

    if (totalPages <= maxButtons) {
      // Mostrar todas las páginas si son pocas
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Mostrar páginas con elipsis
      if (currentPage <= 3) {
        // Al inicio
        for (let i = 1; i <= 4; i++) {
          pages.push(i)
        }
        pages.push('...')
        pages.push(totalPages)
      } else if (currentPage >= totalPages - 2) {
        // Al final
        pages.push(1)
        pages.push('...')
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i)
        }
      } else {
        // En el medio
        pages.push(1)
        pages.push('...')
        pages.push(currentPage - 1)
        pages.push(currentPage)
        pages.push(currentPage + 1)
        pages.push('...')
        pages.push(totalPages)
      }
    }

    return pages
  }

  if (totalItems === 0) {
    return null // No mostrar paginación si no hay items
  }

  return (
    <div className="pagination-container">
      <div className="pagination-info">
        Mostrando <strong>{startItem}</strong> a <strong>{endItem}</strong> de <strong>{totalItems}</strong> resultados
      </div>

      <div className="pagination-controls">
        <div className="pagination-limit">
          <span>Mostrar:</span>
          <select value={itemsPerPage} onChange={handleItemsPerPageChange}>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <div className="pagination-buttons">
          {/* Botón Primera página */}
          <button
            className="pagination-button"
            onClick={() => handlePageChange(1)}
            disabled={currentPage === 1}
            title="Primera página"
          >
            <span className="material-symbols-outlined">first_page</span>
          </button>

          {/* Botón Anterior */}
          <button
            className="pagination-button"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            title="Página anterior"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>

          {/* Números de página */}
          {getPageNumbers().map((page, index) => {
            if (page === '...') {
              return (
                <div key={`ellipsis-${index}`} className="pagination-ellipsis">
                  ...
                </div>
              )
            }

            return (
              <button
                key={page}
                className={`pagination-button ${currentPage === page ? 'active' : ''}`}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </button>
            )
          })}

          {/* Botón Siguiente */}
          <button
            className="pagination-button"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            title="Página siguiente"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>

          {/* Botón Última página */}
          <button
            className="pagination-button"
            onClick={() => handlePageChange(totalPages)}
            disabled={currentPage === totalPages}
            title="Última página"
          >
            <span className="material-symbols-outlined">last_page</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Pagination
