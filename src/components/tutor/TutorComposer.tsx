import { useRef, useState } from 'react'
import { Paperclip, SendHorizontal } from 'lucide-react'
import Button from '../common/Button'

interface Props {
  disabled: boolean
  busy: boolean
  canAttach: boolean
  uploading: boolean
  onSend: (text: string) => Promise<boolean>
  onAttach: (file: File) => void
}

export const TUTOR_MAX_CHARS = 1000
const ACCEPTED_FILES = '.pdf,.docx,.pptx,.txt'

export default function TutorComposer({ disabled, busy, canAttach, uploading, onSend, onAttach }: Props) {
  const [text, setText] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const tooLong = text.length > TUTOR_MAX_CHARS
  const blocked = disabled || busy || tooLong || !text.trim()

  const submit = async () => {
    if (blocked) return
    if (await onSend(text.trim())) setText('')
  }

  return (
    <div className="tutor-composer">
      <input ref={fileInput} type="file" accept={ACCEPTED_FILES} hidden
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onAttach(file)
        }} />
      <Button variant="ghost" size="icon" aria-label="Đính kèm file (PDF, DOCX, PPTX, TXT)" title="Đính kèm file (PDF, DOCX, PPTX, TXT)"
        disabled={disabled || !canAttach || uploading} loading={uploading} onClick={() => fileInput.current?.click()}>
        <Paperclip size={17} />
      </Button>
      <label className="tutor-composer-field">
        <span className="visually-hidden">Câu hỏi cho gia sư AI</span>
        <textarea value={text} rows={2} disabled={disabled}
          placeholder={busy ? 'Gia sư AI đang trả lời…' : 'Hỏi về ngữ pháp, từ vựng, cách giải thích hoặc tài liệu… (Enter để gửi)'}
          onChange={event => setText(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              void submit()
            }
          }} />
        <span className={`tutor-composer-count ${tooLong ? 'is-over' : ''}`}>{text.length}/{TUTOR_MAX_CHARS}</span>
      </label>
      <Button size="icon" aria-label="Gửi câu hỏi" title="Gửi" disabled={blocked} onClick={() => void submit()}>
        <SendHorizontal size={17} />
      </Button>
    </div>
  )
}
