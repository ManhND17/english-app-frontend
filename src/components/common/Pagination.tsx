import { useEffect } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { getPageItems } from '../../utils/pagination'

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

export interface PaginationProps {
  page: number
  totalPages: number
  totalElements: number
  itemName?: string
  loading?: boolean
  size?: number
  sizeOptions?: number[]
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
  sizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onPageChange,
  onSizeChange
}: PaginationProps) {
  const lastPage = Math.max(totalPages - 1, 0)
  const startItem = totalElements === 0 ? 0 : page * size + 1
  const endItem = Math.min((page + 1) * size, totalElements)
  const options = sizeOptions.includes(size) ? sizeOptions : [...sizeOptions, size].sort((a, b) => a - b)

  // Deleting the last row of the last page (or a shrinking filter) leaves the current page past the end; every list page
  // would otherwise need its own guard to avoid showing an empty page.
  useEffect(() => {
    if (!loading && totalPages > 0 && page > lastPage) onPageChange(lastPage)
  }, [loading, totalPages, page, lastPage, onPageChange])

  return (
    <nav className="tm-pagination" aria-label="Phân trang">
      <div className="tm-pagination-layout">
        <span className="tm-pagination-info">
          Hiển thị {startItem} - {endItem} trên tổng {totalElements} {itemName}
        </span>
        {onSizeChange && (
          <select
            className="tm-select tm-select-sm"
            aria-label="Số dòng mỗi trang"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            disabled={loading}
          >
            {options.map(option => <option key={option} value={option}>{option} dòng</option>)}
          </select>
        )}
      </div>
      <div className="tm-pagination-btns">
        <button type="button" disabled={loading || page === 0} onClick={() => onPageChange(0)}
          title="Trang đầu" aria-label="Trang đầu" className="tm-btn-icon-only tm-page-edge">
          <ChevronsLeft size={17} />
        </button>
        <button type="button" disabled={loading || page === 0} onClick={() => onPageChange(page - 1)}
          title="Trang trước" aria-label="Trang trước" className="tm-btn-icon-only">
          <ChevronLeft size={17} />
        </button>

        {getPageItems(page, totalPages).map(item => typeof item === 'string' ? (
          <span key={item} className="tm-page-gap tm-page-number" aria-hidden="true">…</span>
        ) : (
          <button key={item} type="button" disabled={loading} onClick={() => onPageChange(item)}
            aria-label={`Trang ${item + 1}`} aria-current={item === page ? 'page' : undefined}
            className={`tm-btn-icon-only tm-page-number${item === page ? ' tm-btn-current' : ''}`}>
            {item + 1}
          </button>
        ))}
        <span className="tm-page-compact" aria-hidden="true">{totalPages === 0 ? 0 : page + 1} / {totalPages}</span>

        <button type="button" disabled={loading || totalPages === 0 || page >= lastPage} onClick={() => onPageChange(page + 1)}
          title="Trang sau" aria-label="Trang sau" className="tm-btn-icon-only">
          <ChevronRight size={17} />
        </button>
        <button type="button" disabled={loading || totalPages === 0 || page >= lastPage} onClick={() => onPageChange(lastPage)}
          title="Trang cuối" aria-label="Trang cuối" className="tm-btn-icon-only tm-page-edge">
          <ChevronsRight size={17} />
        </button>
      </div>
    </nav>
  )
}
