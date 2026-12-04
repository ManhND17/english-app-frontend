import { ChevronRight } from 'lucide-react'

export interface LeagueBreadcrumbItem {
  label: string
  onClick?: () => void
}

export interface LeagueBreadcrumbProps {
  items: LeagueBreadcrumbItem[]
}

/** The last item is the page you are on; the ones before it lead back. */
export default function LeagueBreadcrumb({ items }: LeagueBreadcrumbProps) {
  return (
    <nav className="lb-breadcrumb" aria-label="Điều hướng giải đấu">
      {items.map((item, index) => {
        const last = index === items.length - 1
        return (
          <span key={item.label} className="lb-breadcrumb-item">
            {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {last || !item.onClick
              ? <span aria-current={last ? 'page' : undefined} className={last ? 'lb-breadcrumb-current' : undefined}>{item.label}</span>
              : <button type="button" className="lb-breadcrumb-link" onClick={item.onClick}>{item.label}</button>}
          </span>
        )
      })}
    </nav>
  )
}
