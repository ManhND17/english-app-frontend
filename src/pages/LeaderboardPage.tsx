import { useState } from 'react'
import AdminRankingPanel from '../components/leaderboard/AdminRankingPanel'
import LeagueAdminPanel from '../components/leaderboard/LeagueAdminPanel'
import LeaderboardOperationsPanel from '../components/leaderboard/LeaderboardOperationsPanel'
import TeacherRankingPanel from '../components/leaderboard/TeacherRankingPanel'

type Tab = 'ranking' | 'leagues' | 'operations'

interface Props {
  role: 'ADMIN' | 'TEACHER'
}

/** System-wide leaderboard. Admins also get the operations tab (daily job and exclusions); teachers only read. */
export default function LeaderboardPage({ role }: Props) {
  const [tab, setTab] = useState<Tab>('ranking')
  const isAdmin = role === 'ADMIN'

  return (
    <div className="tm-page">
      <header className="tm-header">
        <div className="tm-header-left">
          <p className="tm-eyebrow">Toàn hệ thống</p>
          <h2 className="tm-title">Bảng xếp hạng học viên</h2>
        </div>
      </header>

      {isAdmin && (
        <div className="lb-tabs" role="tablist" aria-label="Bảng xếp hạng">
          <button type="button" role="tab" id="lb-tab-ranking" aria-selected={tab === 'ranking'} aria-controls="lb-tabpanel" className={`lb-tab ${tab === 'ranking' ? 'lb-tab--active' : ''}`} onClick={() => setTab('ranking')}>
            Xếp hạng
          </button>
          <button type="button" role="tab" id="lb-tab-leagues" aria-selected={tab === 'leagues'} aria-controls="lb-tabpanel" className={`lb-tab ${tab === 'leagues' ? 'lb-tab--active' : ''}`} onClick={() => setTab('leagues')}>
            Giải đấu
          </button>
          <button type="button" role="tab" id="lb-tab-operations" aria-selected={tab === 'operations'} aria-controls="lb-tabpanel" className={`lb-tab ${tab === 'operations' ? 'lb-tab--active' : ''}`} onClick={() => setTab('operations')}>
            Vận hành
          </button>
        </div>
      )}

      <div id="lb-tabpanel" role={isAdmin ? 'tabpanel' : undefined} aria-labelledby={isAdmin ? `lb-tab-${tab}` : undefined}>
        {!isAdmin ? <TeacherRankingPanel /> : tab === 'ranking' ? <AdminRankingPanel /> : tab === 'leagues' ? <LeagueAdminPanel /> : <LeaderboardOperationsPanel />}
      </div>
    </div>
  )
}
