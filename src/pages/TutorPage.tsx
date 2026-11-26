import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bot } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/common/Button'
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal'
import TutorChatHeader from '../components/tutor/TutorChatHeader'
import TutorComposer from '../components/tutor/TutorComposer'
import TutorConversationList from '../components/tutor/TutorConversationList'
import TutorMessageBubble from '../components/tutor/TutorMessageBubble'
import TutorSuggestions from '../components/tutor/TutorSuggestions'
import { useTutorMessages } from '../hooks/useTutorMessages'
import { ApiError } from '../lib/api'
import { toast } from '../lib/toast'
import { realtimeService } from '../services/realtimeService'
import { tutorService } from '../services/tutorService'
import type { TutorAction, TutorCitation, TutorConfig, TutorConversation, TutorDocument, TutorMessage, TutorMessageMode } from '../types'

const PAGE_SIZE = 30
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
const DEFAULT_LIMITS = { maxMessageChars: 1000, maxAttachments: 3 }

const role = localStorage.getItem('english-app.role')

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback)

/** AI tutor chatbox for teachers and admins; answers stream in over the shared realtime connection. */
export default function TutorPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeId = Number(searchParams.get('conversationId')) || null
  const materialId = Number(searchParams.get('materialId')) || null

  const [conversations, setConversations] = useState<TutorConversation[]>([])
  const [listLoading, setListLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [conversation, setConversation] = useState<TutorConversation | null>(null)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [hasOlder, setHasOlder] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [config, setConfig] = useState<TutorConfig | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const openedMaterial = useRef<number | null>(null)

  const refreshConversation = useCallback(async (conversationId: number) => {
    try {
      setConversation(await tutorService.getConversation(conversationId))
    } catch {
      // The status is shown again on the next load.
    }
  }, [])

  const { messages, errors, reset, addTurn, prepend } = useTutorMessages(() => {
    if (activeId) void refreshConversation(activeId)
  })

  const loadList = useCallback(async () => {
    try {
      const page = await tutorService.listConversations(0, 50)
      setConversations(page.content)
    } catch (err) {
      toast.error(errorText(err, 'Không tải được danh sách hội thoại'))
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    void realtimeService.connect()
    void loadList()
    // The defaults apply until it loads, or if it fails: the server checks the limits again anyway.
    tutorService.config().then(setConfig).catch(() => undefined)
  }, [loadList])

  useEffect(() => {
    if (!materialId || openedMaterial.current === materialId) return
    openedMaterial.current = materialId
    tutorService.createConversation(materialId)
      .then(created => {
        setConversations(current => [created, ...current])
        setSearchParams({ conversationId: String(created.id) }, { replace: true })
      })
      .catch(err => {
        toast.error(errorText(err, 'Không mở được tài liệu'))
        setSearchParams({}, { replace: true })
      })
  }, [materialId, setSearchParams])

  useEffect(() => {
    if (!activeId) {
      setConversation(null)
      reset([])
      return
    }
    let cancelled = false
    setMessagesLoading(true)
    Promise.all([tutorService.getConversation(activeId), tutorService.listMessages(activeId, undefined, PAGE_SIZE)])
      .then(([detail, loaded]) => {
        if (cancelled) return
        setConversation(detail)
        reset(loaded)
        setHasOlder(loaded.length === PAGE_SIZE)
      })
      .catch(err => {
        if (cancelled) return
        toast.error(errorText(err, 'Không tải được hội thoại'))
        setSearchParams({}, { replace: true })
      })
      .finally(() => {
        if (!cancelled) setMessagesLoading(false)
      })
    return () => { cancelled = true }
  }, [activeId, reset, setSearchParams])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  const busy = useMemo(() => messages.some(message => message.status === 'STREAMING'), [messages])

  const select = (conversationId: number) => setSearchParams({ conversationId: String(conversationId) })

  const createConversation = async () => {
    setCreating(true)
    try {
      const created = await tutorService.createConversation()
      setConversations(current => [created, ...current])
      select(created.id)
    } catch (err) {
      toast.error(errorText(err, 'Không tạo được hội thoại'))
    } finally {
      setCreating(false)
    }
  }

  const send = async (mode: TutorMessageMode, content: string, documentId?: number): Promise<boolean> => {
    if (!conversation || sending) return false
    setSending(true)
    try {
      const response = await tutorService.sendMessage(conversation.id, {
        mode,
        content: mode === 'ASK' ? content : undefined,
        documentId,
        clientMessageId: crypto.randomUUID(),
      })
      const now = new Date().toISOString()
      const base = { conversationId: conversation.id, mode, documentId: documentId ?? null, citations: [], actions: [], createdAt: now }
      addTurn(
        { ...base, id: response.userMessageId, role: 'USER', content, status: 'COMPLETED' },
        { ...base, id: response.assistantMessageId ?? -response.userMessageId, role: 'ASSISTANT', content: '', status: response.status },
      )
      if (!conversation.title) void loadList()
      return true
    } catch (err) {
      if (err instanceof ApiError && err.code === 9506) void refreshConversation(conversation.id)
      toast.error(errorText(err, 'Không gửi được câu hỏi'))
      return false
    } finally {
      setSending(false)
    }
  }

  const summarize = (document: TutorDocument) => void send('SUMMARY', `Tóm tắt tài liệu «${document.title}»`, document.id)

  const retry = (failed: TutorMessage) => {
    const index = messages.findIndex(message => message.id === failed.id)
    const question = [...messages.slice(0, index)].reverse().find(message => message.role === 'USER')
    if (!question) return
    void send(question.mode, question.content, question.documentId ?? undefined)
  }

  const cancel = async (messageId: number) => {
    try {
      await tutorService.cancelMessage(messageId)
    } catch (err) {
      toast.error(errorText(err, 'Không dừng được câu trả lời'))
    }
  }

  const attach = async (file: File) => {
    if (!conversation) return
    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast.error('File vượt quá 10 MB')
      return
    }
    setUploading(true)
    try {
      await tutorService.uploadAttachment(conversation.id, file)
      toast.info('Đang đọc tài liệu…')
      await refreshConversation(conversation.id)
    } catch (err) {
      toast.error(errorText(err, 'Không tải được file lên'))
    } finally {
      setUploading(false)
    }
  }

  const loadOlder = async () => {
    if (!conversation || messages.length === 0) return
    try {
      const older = await tutorService.listMessages(conversation.id, messages[0].id, PAGE_SIZE)
      prepend(older)
      setHasOlder(older.length === PAGE_SIZE)
    } catch (err) {
      toast.error(errorText(err, 'Không tải được tin cũ hơn'))
    }
  }

  const remove = async () => {
    if (!conversation) return
    setDeleting(true)
    try {
      await tutorService.deleteConversation(conversation.id)
      setConversations(current => current.filter(item => item.id !== conversation.id))
      setConfirmingDelete(false)
      setSearchParams({})
      toast.success('Đã xóa hội thoại')
    } catch (err) {
      toast.error(errorText(err, 'Không xóa được hội thoại'))
    } finally {
      setDeleting(false)
    }
  }

  // The web has no page for a single exercise, word or grammar point: those open their management lists.
  const openSource = (type: TutorCitation['sourceType'] | TutorAction['type'], id: number, courseId?: number) => {
    if ((type === 'MATERIAL' || type === 'OPEN_MATERIAL') && courseId) navigate(`/resources/${courseId}/materials/${id}`)
    else if (type === 'EXERCISE_ITEM' || type === 'OPEN_EXERCISE' || type === 'GRAMMAR_POINT' || type === 'OPEN_GRAMMAR') navigate('/skill-exercises')
    else if (type === 'VOCABULARY' || type === 'OPEN_VOCABULARY') navigate('/vocabularies')
  }

  const attachmentCount = conversation?.attachments?.length ?? 0

  return (
    <div className="tutor-page">
      <div className={`tutor-layout ${conversation ? 'show-chat' : ''}`}>
        <TutorConversationList conversations={conversations} activeId={activeId} loading={listLoading} creating={creating}
          onSelect={select} onCreate={() => void createConversation()} />

        <section className="tutor-main">
          {!conversation ? (
            <div className="tutor-welcome">
              <span className="tutor-welcome-icon"><Bot size={28} /></span>
              <h3>{messagesLoading || materialId ? 'Đang mở hội thoại…' : 'Gia sư AI của NexLingo'}</h3>
              <p>Hỏi về ngữ pháp, từ vựng, cách giải thích cho học viên, bài luyện phù hợp, hoặc tóm tắt và hỏi đáp tài liệu khóa học. Mọi câu trả lời đều ghi nguồn.</p>
              <Button loading={creating} loadingText="Đang tạo…" onClick={() => void createConversation()}>Bắt đầu hội thoại</Button>
            </div>
          ) : (
            <>
              <TutorChatHeader conversation={conversation} busy={busy || sending}
                onSummarize={summarize} onDelete={() => setConfirmingDelete(true)} onBack={() => setSearchParams({})} />
              <div className="tutor-messages">
                {hasOlder && <Button variant="ghost" size="sm" className="tutor-older" onClick={() => void loadOlder()}>Tải tin cũ hơn</Button>}
                {messagesLoading ? (
                  <div className="tutor-sidebar-note">Đang tải tin nhắn…</div>
                ) : messages.length === 0 ? (
                  <TutorSuggestions disabled={busy || sending} forTeacher={role === 'TEACHER' || role === 'ADMIN'}
                    hasDocument={Boolean(conversation.document)} onPick={question => void send('ASK', question)} />
                ) : messages.map(message => (
                  <TutorMessageBubble key={message.id} message={message} error={errors[message.id]}
                    onCite={citation => openSource(citation.sourceType, citation.sourceId, citation.courseId)}
                    onAction={action => openSource(action.type, action.id, action.courseId)}
                    onCancel={id => void cancel(id)} onRetry={retry} />
                ))}
                <div ref={bottomRef} />
              </div>
              <TutorComposer disabled={messagesLoading || Boolean(conversation.documentRemoved)} busy={busy || sending}
                uploading={uploading}
                maxChars={config?.maxMessageChars ?? DEFAULT_LIMITS.maxMessageChars}
                canAttach={attachmentCount < (config?.attachment.maxPerConversation ?? DEFAULT_LIMITS.maxAttachments)}
                onSend={text => send('ASK', text)} onAttach={file => void attach(file)} />
            </>
          )}
        </section>
      </div>

      <ConfirmDeleteModal isOpen={confirmingDelete} title="Xóa hội thoại" itemName={conversation?.title || 'Hội thoại mới'}
        note="Tin nhắn và file đính kèm của hội thoại sẽ bị xóa." isDeleting={deleting}
        onConfirm={() => void remove()} onCancel={() => setConfirmingDelete(false)} />
    </div>
  )
}
