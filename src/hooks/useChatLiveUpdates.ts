import { useEffect, useRef } from 'react'
import {
  REALTIME_CHAT_CONVERSATION_EVENT,
  REALTIME_CHAT_MESSAGE_EVENT,
  REALTIME_CHAT_MESSAGE_UPDATED_EVENT,
  REALTIME_CHAT_READ_EVENT,
} from '../services/realtimeService'
import type { ChatConversationEventData, ChatMessage, ChatMessageEventData, ChatReadEventData } from '../types'

export interface ChatLiveUpdateHandlers {
  onMessage: (conversationId: number, message: ChatMessage) => void
  onMessageUpdated: (message: ChatMessage) => void
  onRead: (conversationId: number, readerId: number, lastReadMessageId: number) => void
  onConversationChanged: (conversationId: number | null) => void
  /** Called every poll interval; `tick` counts calls so slower refreshes can run every n-th tick. */
  onPoll: (tick: number) => Promise<void>
}

/**
 * Subscribes the chat page to realtime events and runs a polling fallback, which keeps the page live
 * when the WebSocket cannot connect (e.g. the host has WebSockets disabled). Handlers are read through a ref
 * so the subscriptions are set up once instead of on every render.
 */
export function useChatLiveUpdates(handlers: ChatLiveUpdateHandlers, pollMs: number) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    const onMessage = (e: Event) => {
      const { conversationId, message } = (e as CustomEvent<ChatMessageEventData>).detail || {}
      if (conversationId && message) handlersRef.current.onMessage(conversationId, message)
    }
    const onUpdated = (e: Event) => {
      const { message } = (e as CustomEvent<ChatMessageEventData>).detail || {}
      if (message) handlersRef.current.onMessageUpdated(message)
    }
    const onRead = (e: Event) => {
      const { conversationId, readerId, lastReadMessageId } = (e as CustomEvent<ChatReadEventData>).detail || {}
      if (conversationId && readerId && lastReadMessageId) {
        handlersRef.current.onRead(conversationId, readerId, lastReadMessageId)
      }
    }
    const onConversation = (e: Event) => {
      const { conversationId } = (e as CustomEvent<ChatConversationEventData>).detail || {}
      handlersRef.current.onConversationChanged(conversationId ?? null)
    }

    window.addEventListener(REALTIME_CHAT_MESSAGE_EVENT, onMessage)
    window.addEventListener(REALTIME_CHAT_MESSAGE_UPDATED_EVENT, onUpdated)
    window.addEventListener(REALTIME_CHAT_READ_EVENT, onRead)
    window.addEventListener(REALTIME_CHAT_CONVERSATION_EVENT, onConversation)
    return () => {
      window.removeEventListener(REALTIME_CHAT_MESSAGE_EVENT, onMessage)
      window.removeEventListener(REALTIME_CHAT_MESSAGE_UPDATED_EVENT, onUpdated)
      window.removeEventListener(REALTIME_CHAT_READ_EVENT, onRead)
      window.removeEventListener(REALTIME_CHAT_CONVERSATION_EVENT, onConversation)
    }
  }, [])

  useEffect(() => {
    let tick = 0
    let running = false
    const interval = window.setInterval(async () => {
      // A slow response must not stack a second poll on top of the first.
      if (running) return
      running = true
      tick += 1
      try {
        await handlersRef.current.onPoll(tick)
      } catch {
        // Transient network errors: the next tick retries.
      } finally {
        running = false
      }
    }, pollMs)
    return () => window.clearInterval(interval)
  }, [pollMs])
}
