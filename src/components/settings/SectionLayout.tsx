import { ReactNode } from 'react'

export interface SectionItem {
  key: string
  label: string
  /** Small marker after the label, e.g. a group an admin has customized. */
  marked?: boolean
}

export interface SectionLayoutProps {
  items: SectionItem[]
  active: string
  onSelect: (key: string) => void
  children: ReactNode
}

/** A side menu that shows one section of a settings tab at a time (a row of pills on narrow screens). */
export default function SectionLayout({ items, active, onSelect, children }: SectionLayoutProps) {
  return (
    <div className="ss-layout">
      <nav className="ss-sidenav" aria-label="Các mục trong trang">
        {items.map(item => (
          <button
            key={item.key}
            type="button"
            aria-current={active === item.key ? 'true' : undefined}
            className={`ss-sidenav-item${active === item.key ? ' active' : ''}`}
            onClick={() => onSelect(item.key)}
          >
            <span className="ss-sidenav-label">{item.label}</span>
            {item.marked && (
              <span className="ss-sidenav-dot" title="Đã tùy chỉnh" aria-label="Đã tùy chỉnh" />
            )}
          </button>
        ))}
      </nav>
      <div className="ss-section">{children}</div>
    </div>
  )
}
