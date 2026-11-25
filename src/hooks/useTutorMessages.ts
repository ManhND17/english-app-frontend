import { useCallback, useEffect, useRef, useState } from 'react'
import { REALTIME_TUTOR_EVENT } from '../services/realtimeService'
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

/**
 * Messages of one conversation, kept current by tutor.* events. Events can arrive out of order, so deltas are
 * joined by seq and tutor.done replaces the text with the final answer.
 */
export function useTutorMessages(onDocument?: (update: TutorDocumentUpdate) => void) {
  const [messages, setMessages] = useState<TutorMessage[]>([])
  const [errors, setErrors] = useState<Record<number, string>>({})
  const streams = useRef(new Map<number, StreamState>())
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

  useEffect(() => {
    const handle = (event: Event) => {
      const { detail } = event as CustomEvent<TutorRealtimeEvent>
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
        case 'tutor.citations':
          streamOf(detail.data.messageId).citations = detail.data.items
          patch(detail.data.messageId, message => ({ ...message, citations: detail.data.items }))
          break
        case 'tutor.actions':
          streamOf(detail.data.messageId).actions = detail.data.items
          patch(detail.data.messageId, message => ({ ...message, actions: detail.data.items }))
          break
        case 'tutor.done': {
          const state = streamOf(detail.data.messageId)
          state.finished = true
          state.final = { content: detail.data.content, status: detail.data.status }
          patch(detail.data.messageId, message => ({ ...message, content: detail.data.content, status: detail.data.status }))
          break
        }
        case 'tutor.error': {
          const state = streamOf(detail.data.messageId)
          state.finished = true
          state.final = { content: state.text, status: 'FAILED' }
          setErrors(current => ({ ...current, [detail.data.messageId]: detail.data.message }))
          patch(detail.data.messageId, message => ({ ...message, status: 'FAILED' }))
          break
        }
        case 'tutor.document':
          onDocumentRef.current?.({ documentId: detail.data.documentId, status: detail.data.status })
          break
      }
    }
    window.addEventListener(REALTIME_TUTOR_EVENT, handle)
    return () => window.removeEventListener(REALTIME_TUTOR_EVENT, handle)
  }, [patch])

  /** Loaded from REST: a STREAMING answer shows what was saved and waits for tutor.done. */
  const reset = useCallback((loaded: TutorMessage[]) => {
    streams.current.clear()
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
