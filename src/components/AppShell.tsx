import type { ReactNode } from 'react'

/** Layout dùng chung cho admin và teacher. Đưa sidebar/topbar thật vào đây khi tách UI từ App.tsx. */
export function AppShell({ children }: { children: ReactNode }) {
  return <div className="app-shell">{children}</div>
}
