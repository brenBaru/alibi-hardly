import type { Session } from '../../core/types'

/** Mensajes que viajan entre dispositivos. Copilot implementa una versión en red (Supabase o PartyKit). */
export type TransportMessage =
  | { type: 'session'; session: Session }
  | { type: 'action'; name: string; payload: unknown }

export interface GameTransport {
  connect(roomCode: string): void
  publish(message: TransportMessage): void
  subscribe(handler: (message: TransportMessage) => void): () => void
  disconnect(): void
}
