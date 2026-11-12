import { chatService, CHAT_UNREAD_CHANGED } from './chatService'
import type { ChatMessageEventData, ChatReadEventData, RealtimeEvent } from '../types'

export const REALTIME_CHAT_MESSAGE_EVENT = 'english-app:realtime-chat-message'
export const REALTIME_CHAT_READ_EVENT = 'english-app:realtime-chat-read'

class RealtimeClient {
  private socket: WebSocket | null = null
  private reconnectTimer: number | null = null
  private reconnectDelay = 1000
  private maxReconnectDelay = 30000
  private isConnecting = false
  private explicitClose = false

  private getWsUrl(ticket: string): string {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'
    let wsBase: string

    if (apiUrl.startsWith('https://')) {
      wsBase = apiUrl.replace(/^https:\/\//, 'wss://').replace(/\/api\/v1\/?$/, '/api/v1/ws')
    } else if (apiUrl.startsWith('http://')) {
      wsBase = apiUrl.replace(/^http:\/\//, 'ws://').replace(/\/api\/v1\/?$/, '/api/v1/ws')
    } else {
      const loc = window.location
      const proto = loc.protocol === 'https:' ? 'wss:' : 'ws:'
      wsBase = `${proto}//${loc.host}/api/v1/ws`
    }

    return `${wsBase}?ticket=${encodeURIComponent(ticket)}`
  }

  public async connect(): Promise<void> {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return
    }

    const token = localStorage.getItem('english-app.accessToken')
    if (!token) {
      return
    }

    if (this.isConnecting) return
    this.isConnecting = true
    this.explicitClose = false

    try {
      const { ticket } = await chatService.getRealtimeTicket()
      const url = this.getWsUrl(ticket)
      const ws = new WebSocket(url)

      ws.onopen = () => {
        this.isConnecting = false
        this.reconnectDelay = 1000
        if (this.reconnectTimer) {
          window.clearTimeout(this.reconnectTimer)
          this.reconnectTimer = null
        }
      }

      ws.onmessage = (event: MessageEvent<string>) => {
        try {
          const raw = typeof event.data === 'string' ? event.data : ''
          if (!raw || raw === 'pong' || raw === 'ping') return
          const payload = JSON.parse(raw) as RealtimeEvent

          if (payload.type === 'chat.message') {
            window.dispatchEvent(
              new CustomEvent<ChatMessageEventData>(REALTIME_CHAT_MESSAGE_EVENT, {
                detail: payload.data as ChatMessageEventData,
              })
            )
            window.dispatchEvent(new Event(CHAT_UNREAD_CHANGED))
          } else if (payload.type === 'chat.read') {
            window.dispatchEvent(
              new CustomEvent<ChatReadEventData>(REALTIME_CHAT_READ_EVENT, {
                detail: payload.data as ChatReadEventData,
              })
            )
            window.dispatchEvent(new Event(CHAT_UNREAD_CHANGED))
          }
        } catch {
          // Ignore invalid frames
        }
      }

      ws.onclose = () => {
        this.socket = null
        this.isConnecting = false
        if (!this.explicitClose) {
          this.scheduleReconnect()
        }
      }

      ws.onerror = () => {
        this.socket = null
        this.isConnecting = false
        if (!this.explicitClose) {
          this.scheduleReconnect()
        }
      }

      this.socket = ws
    } catch {
      this.isConnecting = false
      if (!this.explicitClose) {
        this.scheduleReconnect()
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return
    const token = localStorage.getItem('english-app.accessToken')
    if (!token) return

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay)
      this.connect()
    }, this.reconnectDelay)
  }

  public disconnect(): void {
    this.explicitClose = true
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.socket) {
      this.socket.close()
      this.socket = null
    }
    this.isConnecting = false
  }
}

export const realtimeService = new RealtimeClient()

