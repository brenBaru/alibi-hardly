import type { GameTransport, TransportMessage } from './GameTransport'

/** Transporte local: sincroniza pestañas del mismo navegador mediante BroadcastChannel. */
export class LocalTransport implements GameTransport {
  private channel: BroadcastChannel | null = null
  private handlers = new Set<(message: TransportMessage) => void>()

  connect(roomCode: string): void {
    this.disconnect()
    const channel = new BroadcastChannel(`alibi-hardly-${roomCode}`)
    channel.onmessage = (event: MessageEvent<TransportMessage>) => {
      this.handlers.forEach((handler) => handler(event.data))
    }
    this.channel = channel
  }

  publish(message: TransportMessage): void {
    this.channel?.postMessage(message)
  }

  subscribe(handler: (message: TransportMessage) => void): () => void {
    this.handlers.add(handler)
    return () => {
      this.handlers.delete(handler)
    }
  }

  disconnect(): void {
    this.channel?.close()
    this.channel = null
  }
}
