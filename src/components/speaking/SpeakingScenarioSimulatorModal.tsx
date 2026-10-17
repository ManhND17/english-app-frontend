import React, { useEffect, useRef, useState } from 'react'
import {
  MessageSquare,
  Play,
  RotateCcw,
  Send,
  User,
  X,
} from 'lucide-react'
import Button from '../common/Button'
import type { SpeakingScenario } from '../../types'

export interface SpeakingScenarioSimulatorModalProps {
  scenario: SpeakingScenario | null
  isOpen: boolean
  onClose: () => void
}

interface ChatMessage {
  id: string
  speaker: 'AI' | 'USER'
  text: string
  time: string
}

export const SpeakingScenarioSimulatorModal: React.FC<SpeakingScenarioSimulatorModalProps> = ({
  scenario,
  isOpen,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputText, setInputText] = useState('')
  const [isResponding, setIsResponding] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const resetChat = () => {
    if (!scenario) return
    const now = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    const greetingText = `Hello! I'm ${scenario.aiRoleName || 'your conversation partner'}. Welcome to our scenario "${scenario.titleEn || scenario.titleVi}". How can I help you today?`
    setMessages([
      {
        id: 'msg-0',
        speaker: 'AI',
        text: greetingText,
        time: now,
      },
    ])
    setInputText('')
  }

  useEffect(() => {
    if (isOpen && scenario) {
      resetChat()
    }
  }, [isOpen, scenario?.id])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isResponding])

  if (!isOpen || !scenario) return null

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || inputText).trim()
    if (!text || isResponding) return

    const now = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      speaker: 'USER',
      text,
      time: now,
    }

    setMessages((prev) => [...prev, userMsg])
    setInputText('')
    setIsResponding(true)

    setTimeout(() => {
      const aiReplies: Record<string, string[]> = {
        default: [
          `That sounds great. Regarding "${scenario.titleEn || scenario.titleVi}", could you tell me more about your requirements?`,
          `Certainly! I understand your point. What else can I prepare for you?`,
          `Thank you for providing that detail. Let's make sure we accomplish our goal: "${scenario.goalDescription || 'Complete conversation'}".`,
          `Understood. Everything is noted down and ready for you!`,
        ],
      }
      const pool = aiReplies.default
      const randomReply = pool[Math.floor(Math.random() * pool.length)]

      const aiMsg: ChatMessage = {
        id: `msg-ai-${Date.now()}`,
        speaker: 'AI',
        text: `${randomReply}`,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      }

      setMessages((prev) => [...prev, aiMsg])
      setIsResponding(false)
    }, 700)
  }

  return (
    <div
      className="cc-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section
        className="cc-modal cf-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sm-sim-title"
        style={{ maxWidth: '680px', width: '100%', height: '620px', display: 'flex', flexDirection: 'column' }}
      >
        <header className="cf-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Play size={18} style={{ color: 'var(--brand, #e03e00)' }} />
            <div>
              <h2 id="sm-sim-title" style={{ fontSize: '17px', fontWeight: 700 }}>
                Thử nghiệm đàm thoại: {scenario.titleVi}
              </h2>
              <span style={{ fontSize: '12.5px', color: '#64748b' }}>
                Đóng vai học viên để kiểm tra phong thái phản hồi của {scenario.aiRoleName}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="sm-scenario-action-btn"
              title="Bắt đầu lại cuộc hội thoại"
              onClick={resetChat}
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className="cc-modal-close"
              aria-label="Đóng"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div
          className="scroll-area scroll-area--vertical"
          style={{ flex: 1, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px', background: '#fafafa', overflowY: 'auto' }}
        >
          {messages.map((m) => {
            const isAi = m.speaker === 'AI'
            return (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  gap: '10px',
                  maxWidth: '85%',
                  alignSelf: isAi ? 'flex-start' : 'flex-end',
                  flexDirection: isAi ? 'row' : 'row-reverse',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    flexShrink: 0,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '12px',
                    fontWeight: 800,
                    background: isAi ? '#e2e8f0' : '#ffedd5',
                    color: isAi ? '#334155' : 'var(--brand, #e03e00)',
                  }}
                >
                  {isAi ? 'AI' : 'HV'}
                </div>
                <div
                  style={{
                    background: isAi ? '#ffffff' : '#e03e00',
                    color: isAi ? '#1e293b' : '#ffffff',
                    padding: '10px 14px',
                    borderRadius: '12px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                    fontSize: '13.5px',
                    lineHeight: '1.45',
                  }}
                >
                  <div style={{ fontSize: '11px', opacity: 0.8, marginBottom: '3px' }}>
                    {isAi ? scenario.aiRoleName : 'Bạn (Giáo viên thử nghiệm)'} · {m.time}
                  </div>
                  <div>{m.text}</div>
                </div>
              </div>
            )
          })}

          {isResponding && (
            <div style={{ display: 'flex', gap: '8px', alignSelf: 'flex-start', alignItems: 'center', color: '#64748b', fontSize: '12.5px', padding: '6px 12px' }}>
              <div className="sp-spin" style={{ width: '14px', height: '14px', border: '2px solid #cbd5e1', borderTopColor: '#e03e00', borderRadius: '50%' }} />
              <span>{scenario.aiRoleName} đang soạn câu trả lời...</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {scenario.hintPhrases && scenario.hintPhrases.length > 0 && (
          <div style={{ padding: '8px 16px', background: '#f1f5f9', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '6px', overflowX: 'auto', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#64748b', whiteSpace: 'nowrap' }}>
              Gợi ý nhanh:
            </span>
            {scenario.hintPhrases.map((hint, idx) => (
              <button
                key={idx}
                type="button"
                style={{
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '14px',
                  padding: '3px 10px',
                  fontSize: '12px',
                  color: '#334155',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
                onClick={() => handleSend(hint)}
              >
                {hint}
              </button>
            ))}
          </div>
        )}

        <footer style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0', background: '#ffffff', display: 'flex', gap: '8px' }}>
          <input
            className="cf-input"
            style={{ flex: 1, height: '40px' }}
            placeholder={`Nhập tin nhắn đàm thoại với ${scenario.aiRoleName}...`}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleSend()
              }
            }}
          />
          <Button
            type="button"
            variant="primary"
            icon={<Send size={15} />}
            disabled={!inputText.trim() || isResponding}
            onClick={() => handleSend()}
          >
            Gửi
          </Button>
        </footer>
      </section>
    </div>
  )
}
