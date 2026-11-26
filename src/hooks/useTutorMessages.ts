import { useCallback, useEffect, useRef, useState } from 'react'
import { REALTIME_TUTOR_EVENT } from '../services/realtimeService'
import { tutorService } from '../services/tutorService'
import type { TutorAction, TutorCitation, TutorDocumentStatus, TutorMessage, TutorMessageStatus, TutorRealtimeEvent } from '../types'

interface StreamState {
  nextSeq: number
  pending: Map<number, string>
  text: string
  finished: boolean
  final?: { content: string; status: TutorMessageStatus }
  citations?: TutorCitation[]
  actions?: TutorAction[]
}

export interface TutorDocumentUpdate {
  documentId: number
  status: TutorDocumentStatus
}

/** A STREAMING answer silent for this long is checked over REST, in case its final event was lost. */
const SILENCE_MS = 5000
/** The server cuts an answer after 60 s (summaries 120 s); one still streaming after this is treated as failed. */
const GIVE_UP_MS = 3 * 60 * 1000
const CHECK_EVERY_MS = 2000
const LOST_ANSWER = 'Không nhận được câu trả lời, vui lòng thử lại'

type FinalState = Pick<TutorMessage, 'id' | 'content' | 'status' | 'citations' | 'actions'>

/**
 * Messages of one conversation, kept current by tutor.* events. Events can arrive out of order, so deltas are
 * joined by seq, and tutor.done / tutor.error settle the message with the whole final state.
 */
export function useTutorMessages(onDocument?: (update: TutorDocumentUpdate) => void) {
  const [messages, setMessages] = useState<TutorMessage[]>([])
  const [errors, setErrors] = useState<Record<number, string>>({})
  const streams = useRef(new Map<number, StreamState>())
  const messagesRef = useRef(messages)
  messagesRef.current = messages
  const firstSeen = useRef(new Map<number, number>())
  const lastHeard = useRef(new Map<number, number>())
  const checking = useRef(new Set<number>())
  const onDocumentRef = useRef(onDocument)
  onDocumentRef.current = onDocument

  const patch = useCallback((messageId: number, change: (message: TutorMessage) => TutorMessage) => {
    setMessages(current => current.map(message => (message.id === messageId ? change(message) : message)))
  }, [])

  const streamOf = (messageId: number) => {
    let state = streams.current.get(messageId)
    if (!state) {
      state = { nextSeq: 1, pending: new Map(), text: '', finished: false }
      streams.current.set(messageId, state)
    }
    return state
  }

  const settle = useCallback((settled: FinalState, error?: string) => {
    const state = streamOf(settled.id)
    state.finished = true
    state.final = { content: settled.content, status: settled.status }
    state.citations = settled.citations
    state.actions = settled.actions
    if (error) setErrors(current => ({ ...current, [settled.id]: error }))
    patch(settled.id, message => ({ ...message, ...settled }))
  }, [patch])

  useEffect(() => {
    const handle = (event: Event) => {
      const { detail } = event as CustomEvent<TutorRealtimeEvent>
      if (detail.type !== 'tutor.document') lastHeard.current.set(detail.data.messageId, Date.now())
      switch (detail.type) {
        case 'tutor.delta': {
          const state = streamOf(detail.data.messageId)
          if (state.finished) return
          state.pending.set(detail.data.seq, detail.data.text)
          while (state.pending.has(state.nextSeq)) {
            state.text += state.pending.get(state.nextSeq)
            state.pending.delete(state.nextSeq)
            state.nextSeq += 1
          }
          const text = state.text
          patch(detail.data.messageId, message => (text.length > message.content.length ? { ...message, content: text } : message))
          break
        }
        case 'tutor.citations': {
          const state = streamOf(detail.data.messageId)
          if (state.finished) return
          state.citations = detail.data.items
          patch(detail.data.messageId, message => ({ ...message, citations: detail.data.items }))
          break
        }
        case 'tutor.actions': {
          const state = streamOf(detail.data.messageId)
          if (state.finished) return
          state.actions = detail.data.items
          patch(detail.data.messageId, message => ({ ...message, actions: detail.data.items }))
          break
        }
        case 'tutor.done': {
          const state = streamOf(detail.data.messageId)
          // Older servers sent citations/actions only in their own events.
          const citations = detail.data.citations ?? state.citations ?? []
          const actions = detail.data.actions ?? state.actions ?? []
          settle({ id: detail.data.messageId, content: detail.data.content, status: detail.data.status, citations, actions })
          break
        }
        case 'tutor.error': {
          const state = streamOf(detail.data.messageId)
          settle({ id: detail.data.messageId, content: detail.data.content ?? state.text, status: 'FAILED', citations: [], actions: [] },
            detail.data.message)
          break
        }
        case 'tutor.document':
          onDocumentRef.current?.({ documentId: detail.data.documentId, status: detail.data.status })
          break
      }
    }
    window.addEventListener(REALTIME_TUTOR_EVENT, handle)
    return () => window.removeEventListener(REALTIME_TUTOR_EVENT, handle)
  }, [patch, settle])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now()
      for (const message of messagesRef.current) {
        if (message.role !== 'ASSISTANT' || message.status !== 'STREAMING' || checking.current.has(message.id)) continue
        const seen = firstSeen.current.get(message.id) ?? now
        firstSeen.current.set(message.id, seen)
        if (now - (lastHeard.current.get(message.id) ?? seen) < SILENCE_MS) continue
        checking.current.add(message.id)
        tutorService.getMessage(message.id)
          .then(current => {
            if (current.status !== 'STREAMING') settle(current)
            else if (Date.now() - seen > GIVE_UP_MS) settle({ ...current, status: 'FAILED' }, LOST_ANSWER)
          })
          .catch(() => undefined)
          .finally(() => {
            checking.current.delete(message.id)
            lastHeard.current.set(message.id, Date.now())
          })
      }
    }, CHECK_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [settle])

  /** Loaded from REST: a STREAMING answer shows what was saved and waits for its final event. */
  const reset = useCallback((loaded: TutorMessage[]) => {
    streams.current.clear()
    firstSeen.current.clear()
    lastHeard.current.clear()
    setErrors({})
    setMessages(loaded)
  }, [])

  /** Adds a question and its empty answer; events that arrived before the send response are applied at once. */
  const addTurn = useCallback((question: TutorMessage, answer: TutorMessage) => {
    const early = streams.current.get(answer.id)
    const withEarly: TutorMessage = !early ? answer : {
      ...answer,
      content: early.final?.content ?? early.text,
      status: early.final?.status ?? answer.status,
      citations: early.citations ?? answer.citations,
      actions: early.actions ?? answer.actions,
    }
    setMessages(current => [...current.filter(message => message.id !== question.id && message.id !== answer.id), question, withEarly])
  }, [])

  const prepend = useCallback((older: TutorMessage[]) => {
    setMessages(current => [...older.filter(message => !current.some(existing => existing.id === message.id)), ...current])
  }, [])

  return { messages, errors, reset, addTurn, prepend }
}
