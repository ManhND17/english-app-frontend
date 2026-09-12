import { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface PaginationProps {
  page: number
  totalPages: number
  totalElements: number
  itemName?: string
  loading?: boolean
  size?: number
  onPageChange: (newPage: number) => void
  onSizeChange?: (newSize: number) => void
}

export default function Pagination({
  page,
  totalPages,
  totalElements,
  itemName = 'mục',
  loading = false,
  size = 10,
  onPageChange,
  onSizeChange
}: PaginationProps) {
  const startItem = totalElements === 0 ? 0 : page * size + 1
  const endItem = Math.min((page + 1) * size, totalElements)

  return (
    <div className="tm-pagination">
      <div className="tm-pagination-layout">
        <span className="tm-pagination-info">
          Hiển thị {startItem} - {endItem} trên tổng {totalElements} {itemName}
        </span>
        {onSizeChange && (
          <select 
            className="tm-select tm-select-sm" 
            value={size} 
            onChange={(e) => onSizeChange(Number(e.target.value))}
            disabled={loading}
          >
            <option value={10}>10 dòng</option>
            <option value={20}>20 dòng</option>
            <option value={50}>50 dòng</option>
            <option value={100}>100 dòng</option>
          </select>
        )}
      </div>
      <div className="tm-pagination-btns">
        <button
          type="button"
          disabled={loading || page === 0}
          onClick={() => onPageChange(page - 1)}
          title="Trang trước"
          className="tm-btn-icon-only"
        >
          <ChevronLeft size={17} />
        </button>
        
        <button
          type="button"
          disabled
          className="tm-btn-icon-only tm-btn-current"
          title="Trang hiện tại"
        >
          {totalPages === 0 ? 0 : page + 1}
        </button>

        <button
          type="button"
          disabled={loading || totalPages === 0 || page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
          title="Trang sau"
          className="tm-btn-icon-only"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  )
}
