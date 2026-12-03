import { DEBUG } from '../core/debug'
import type { Player, Session } from '../core/types'
import { useGame } from './useGame'

/** El jugador que está mirando esta pantalla: yo, o (solo en modo prueba) el que elegí en el selector. */
export function useViewer(session: Session): Player {
  const meId = useGame((s) => s.me?.id)
  const debugId = useGame((s) => s.debugViewerId)
  const wanted = DEBUG && debugId ? debugId : meId
  return session.players.find((p) => p.id === wanted) ?? session.players.find((p) => p.id === meId) ?? session.players[0]
}
