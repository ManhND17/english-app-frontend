import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookMarked, FileUp, ShieldCheck } from 'lucide-react'
import VocabularyManagementPage from './VocabularyManagementPage'
import VocabularyReviewPage from './VocabularyReviewPage'
import VocabularyImportPage from './VocabularyImportPage'
import { vocabularyService } from '../services/vocabularyService'

type Tab = 'library' | 'review' | 'imports'

const TABS: { key: Tab; label: string; icon: JSX.Element }[] = [
  { key: 'library', label: 'Kho từ vựng', icon: <BookMarked size={15} /> },
  { key: 'review', label: 'Chờ duyệt', icon: <ShieldCheck size={15} /> },
  { key: 'imports', label: 'Nhập từ nguồn mở', icon: <FileUp size={15} /> },
]

interface Props {
  role: 'ADMIN' | 'TEACHER'
}

export default function VocabularyHubPage({ role }: Props) {
  const [params, setParams] = useSearchParams()
  const [pendingCount, setPendingCount] = useState<number | null>(null)
  const tab: Tab = TABS.find(item => item.key === params.get('tab'))?.key ?? 'library'
  const isAdmin = role === 'ADMIN'

  const refreshPending = useCallback(() => {
    vocabularyService.list({ status: 'PENDING_REVIEW', size: 1 })
      .then(res => setPendingCount(res.totalElements))
      .catch(() => setPendingCount(null))
  }, [])

  useEffect(() => { if (isAdmin) refreshPending() }, [isAdmin, tab, refreshPending])

  if (!isAdmin) return <VocabularyManagementPage canManage isAdmin={false} />

  const setTab = (next: Tab) => setParams(next === 'library' ? {} : { tab: next })

  return (
    <div className="sm-page">
      <div className="sm-subnav-tabs" role="tablist" aria-label="Từ vựng">
        {TABS.map(item => (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`vocab-tab-${item.key}`}
            aria-selected={tab === item.key}
            aria-controls="vocab-tabpanel"
            className={`sm-subnav-tab${tab === item.key ? ' active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.key === 'review' && pendingCount != null && pendingCount > 0 && <span className="sm-subnav-badge">{pendingCount}</span>}
          </button>
        ))}
      </div>

      <div id="vocab-tabpanel" role="tabpanel" aria-labelledby={`vocab-tab-${tab}`}>
        {tab === 'library' ? <VocabularyManagementPage canManage isAdmin />
          : tab === 'review' ? <VocabularyReviewPage onQueueChange={refreshPending} />
            : <VocabularyImportPage />}
      </div>
    </div>
  )
}
