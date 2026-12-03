import type { Session, VerdictInput } from '../../core/types'

/** Mensajes entre dispositivos. El anfitrión es la autoridad: los invitados piden, el anfitrión decide y publica. */
export type TransportMessage =
  | { type: 'hello'; playerId: string; nick: string; pk?: JsonWebKey }
  | { type: 'sync-request'; playerId: string }
  | { type: 'leave'; playerId: string }
  | { type: 'share-clue'; playerId: string; clueId: string }
  | {
      type: 'seal'
      playerId: string
      ownerId: string
      verdict: VerdictInput
      stamps: string[]
      objectives: string[]
    }
  | { type: 'session'; session: Session; rev: number; sentAt: number }
  | { type: 'denied'; playerId: string; reason: 'started' | 'full' }
  | { type: 'closed' }
  /** Casos propios: el invitado no tiene el archivo, se lo pide al anfitrión. */
  | { type: 'case-request'; playerId: string; part: CasePart }
  | { type: 'case-chunk'; part: CasePart; caseId: string; index: number; total: number; data: string }
  /** Kit privado de un jugador (su dossier). `enc` indica si viene cifrado para su celular. */
  | { type: 'kit'; playerId: string; enc: boolean; payload: string }

/** 'public' = esqueleto sin secretos; 'full' = caso completo (solo en la revelación). */
export type CasePart = 'public' | 'full'

export type TransportStatus = 'online' | 'offline'

export interface GameTransport {
  /** Se conecta a la sala. Resuelve cuando el canal ya está listo. */
  connect(roomCode: string, playerId: string): Promise<void>
  /** Envía un mensaje a los demás dispositivos de la sala (no a sí mismo). */
  publish(message: TransportMessage): void
  subscribe(handler: (message: TransportMessage) => void): () => void
  /** Avisa qué ids de jugador están conectados ahora, incluido uno mismo. */
  onPresence(handler: (playerIds: string[]) => void): () => void
  /** Avisa cuando la conexión se cae y cuando vuelve. */
  onStatus(handler: (status: TransportStatus) => void): () => void
  disconnect(): void
}
