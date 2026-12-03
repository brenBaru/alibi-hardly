import type { GameTransport, TransportMessage, TransportStatus } from './GameTransport'

type Envelope =
  | { kind: 'msg'; payload: TransportMessage }
  | { kind: 'ping'; playerId: string }
  | { kind: 'bye'; playerId: string }

const PING_EVERY_MS = 2000
const OFFLINE_AFTER_MS = 7000

/** Transporte local: conecta pestañas del mismo navegador con BroadcastChannel. Sirve para probar sin internet. */
export class LocalTransport implements GameTransport {
  private channel: BroadcastChannel | null = null
  private playerId = ''
  private handlers = new Set<(m: TransportMessage) => void>()
  private presenceHandlers = new Set<(ids: string[]) => void>()
  private statusHandlers = new Set<(s: TransportStatus) => void>()
  private lastSeen = new Map<string, number>()
  private timer: ReturnType<typeof setInterval> | undefined

  connect(roomCode: string, playerId: string): Promise<void> {
    this.disconnect()
    this.playerId = playerId
    const channel = new BroadcastChannel(`alibi-hardly-${roomCode}`)
    channel.onmessage = (event: MessageEvent<Envelope>) => {
      const env = event.data
      if (env.kind === 'msg') {
        this.handlers.forEach((h) => h(env.payload))
      } else if (env.kind === 'ping') {
        const isNew = !this.lastSeen.has(env.playerId)
        this.lastSeen.set(env.playerId, Date.now())
        this.emitPresence()
        // Alguien nuevo apareció: le contesto enseguida para que me vea sin esperar el próximo latido.
        if (isNew) this.ping()
      } else {
        this.lastSeen.delete(env.playerId)
        this.emitPresence()
      }
    }
    this.channel = channel
    this.ping()
    this.timer = setInterval(() => this.ping(), PING_EVERY_MS)
    this.statusHandlers.forEach((h) => h('online'))
    return Promise.resolve()
  }

  private ping() {
    this.lastSeen.set(this.playerId, Date.now())
    this.channel?.postMessage({ kind: 'ping', playerId: this.playerId } satisfies Envelope)
    this.emitPresence()
  }

  private emitPresence() {
    const now = Date.now()
    for (const [id, t] of this.lastSeen) if (now - t > OFFLINE_AFTER_MS) this.lastSeen.delete(id)
    const ids = Array.from(this.lastSeen.keys())
    this.presenceHandlers.forEach((h) => h(ids))
  }

  publish(message: TransportMessage): void {
    this.channel?.postMessage({ kind: 'msg', payload: message } satisfies Envelope)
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
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    if (this.channel) {
      this.channel.postMessage({ kind: 'bye', playerId: this.playerId } satisfies Envelope)
      this.channel.close()
    }
    this.channel = null
    this.lastSeen.clear()
  }
}
