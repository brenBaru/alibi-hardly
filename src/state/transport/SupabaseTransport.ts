import type { GameTransport, TransportMessage, TransportStatus } from './GameTransport'

/** Forma mínima del canal de Supabase Realtime que usamos. Permite probar sin la librería real. */
export interface RealtimeChannelLike {
  on(
    type: 'broadcast' | 'presence',
    filter: { event: string },
    callback: (message: { payload?: unknown }) => void,
  ): RealtimeChannelLike
  subscribe(callback?: (status: string) => void): RealtimeChannelLike
  send(args: { type: 'broadcast'; event: string; payload: unknown }): Promise<unknown>
  track(payload: Record<string, unknown>): Promise<unknown>
  presenceState(): Record<string, unknown>
}

export interface RealtimeClientLike {
  channel(name: string, options?: unknown): RealtimeChannelLike
  removeChannel(channel: RealtimeChannelLike): Promise<unknown>
}

const EVENT = 'msg'
const CONNECT_TIMEOUT_MS = 10000
const CONNECT_ERROR = 'No se pudo conectar con el servidor. Revisá tu conexión a internet.'

/** Transporte en red: Supabase Realtime (Broadcast para los mensajes, Presence para saber quién está conectado). */
export class SupabaseTransport implements GameTransport {
  private channel: RealtimeChannelLike | null = null
  private handlers = new Set<(m: TransportMessage) => void>()
  private presenceHandlers = new Set<(ids: string[]) => void>()
  private statusHandlers = new Set<(s: TransportStatus) => void>()

  private client: RealtimeClientLike

  constructor(client: RealtimeClientLike) {
    this.client = client
  }

  connect(roomCode: string, playerId: string): Promise<void> {
    this.disconnect()
    const channel = this.client.channel(`room:${roomCode}`, {
      config: { broadcast: { self: false, ack: false }, presence: { key: playerId } },
    })
    this.channel = channel

    channel.on('broadcast', { event: EVENT }, (message) => {
      this.handlers.forEach((h) => h(message.payload as TransportMessage))
    })
    channel.on('presence', { event: 'sync' }, () => {
      const ids = Object.keys(channel.presenceState())
      this.presenceHandlers.forEach((h) => h(ids))
    })

    return new Promise<void>((resolve, reject) => {
      let settled = false
      const fail = () => {
        if (settled) return
        settled = true
        clearTimeout(timeout)
        reject(new Error(CONNECT_ERROR))
      }
      const timeout = setTimeout(fail, CONNECT_TIMEOUT_MS)

      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel.track({ playerId, at: Date.now() })
          this.statusHandlers.forEach((h) => h('online'))
          if (!settled) {
            settled = true
            clearTimeout(timeout)
            resolve()
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          this.statusHandlers.forEach((h) => h('offline'))
          fail()
        }
      })
    })
  }

  publish(message: TransportMessage): void {
    void this.channel?.send({ type: 'broadcast', event: EVENT, payload: message })
  }

  subscribe(handler: (m: TransportMessage) => void): () => void {
    this.handlers.add(handler)
    return () => {
      this.handlers.delete(handler)
    }
  }

  onPresence(handler: (ids: string[]) => void): () => void {
    this.presenceHandlers.add(handler)
    return () => {
      this.presenceHandlers.delete(handler)
    }
  }

  onStatus(handler: (s: TransportStatus) => void): () => void {
    this.statusHandlers.add(handler)
    return () => {
      this.statusHandlers.delete(handler)
    }
  }

  disconnect(): void {
    if (this.channel) void this.client.removeChannel(this.channel)
    this.channel = null
  }
}
