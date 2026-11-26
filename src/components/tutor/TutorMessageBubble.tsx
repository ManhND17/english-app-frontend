import { Bot, BookOpen, Check, Copy, FileText, RotateCcw, Square } from 'lucide-react'
import { useState } from 'react'
import Button from '../common/Button'
import { toast } from '../../lib/toast'
import TutorMarkdown from './TutorMarkdown'
import type { TutorAction, TutorCitation, TutorMessage } from '../../types'
import { pageWord } from '../../utils/tutorUnits'

interface Props {
  message: TutorMessage
  error?: string
  onCite: (citation: TutorCitation) => void
  onAction: (action: TutorAction) => void
  onCancel: (messageId: number) => void
  onRetry: (message: TutorMessage) => void
}

const SOURCE_LABELS: Record<TutorCitation['sourceType'], string> = {
  GRAMMAR_POINT: 'Ngữ pháp',
  EXERCISE_ITEM: 'Bài luyện',
  VOCABULARY: 'Từ vựng',
  MATERIAL: 'Tài liệu khóa học',
  ATTACHMENT: 'File đính kèm',
}

export default function TutorMessageBubble({ message, error, onCite, onAction, onCancel, onRetry }: Props) {
  if (message.role === 'USER') {
    return (
      <div className="tutor-row tutor-row--user">
        <div className="tutor-bubble tutor-bubble--user">{message.content}</div>
      </div>
    )
  }

  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error('Không sao chép được')
    }
  }
  const streaming = message.status === 'STREAMING'
  const citations = message.citations ?? []
  const actions = message.actions ?? []

  return (
    <div className="tutor-row">
      <span className="tutor-avatar" aria-hidden="true"><Bot size={16} /></span>
      <div className="tutor-bubble tutor-bubble--ai">
        {message.content
          ? <TutorMarkdown text={message.content} citations={citations} onCite={onCite} />
          : streaming && <span className="tutor-typing" aria-label="Gia sư AI đang trả lời"><i /><i /><i /></span>}

        {citations.length > 0 && (
          <div className="tutor-sources">
            <span className="tutor-sources-label">Nguồn</span>
            {citations.map(citation => (
              <button key={citation.n} type="button" className="tutor-source" onClick={() => onCite(citation)}>
                <span className="tutor-source-n">{citation.n}</span>
                <span className="tutor-source-text">
                  {SOURCE_LABELS[citation.sourceType]} · {citation.title}{citation.page ? ` · ${pageWord(citation.unit)} ${citation.page}` : ''}
                </span>
              </button>
            ))}
          </div>
        )}

        {actions.length > 0 && (
          <div className="tutor-actions">
            {actions.map(action => (
              <Button key={`${action.type}-${action.id}`} variant="outline" size="sm"
                icon={action.type === 'OPEN_MATERIAL' ? <FileText size={14} /> : <BookOpen size={14} />}
                onClick={() => onAction(action)}>
                {action.label}
              </Button>
            ))}
          </div>
        )}

        {streaming && (
          <div className="tutor-bubble-footer">
            <Button variant="ghost" size="sm" icon={<Square size={13} />} onClick={() => onCancel(message.id)}>Dừng</Button>
          </div>
        )}
        {!streaming && message.content && (
          <div className="tutor-bubble-footer">
            <Button variant="ghost" size="sm" icon={copied ? <Check size={13} /> : <Copy size={13} />} onClick={() => void copy()}>
              {copied ? 'Đã sao chép' : 'Sao chép'}
            </Button>
          </div>
        )}
        {message.status === 'CANCELLED' && <div className="tutor-status">Đã dừng</div>}
        {message.status === 'FAILED' && (
          <div className="tutor-bubble-footer tutor-status tutor-status--error">
            <span>{error || 'Gia sư AI chưa trả lời được câu này.'}</span>
            <Button variant="ghost" size="sm" icon={<RotateCcw size={13} />} onClick={() => onRetry(message)}>Thử lại</Button>
          </div>
        )}
      </div>
    </div>
  )
}
