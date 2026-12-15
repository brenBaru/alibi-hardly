import type { Character, Clue, MysteryCase, Stage } from './caseTypes'
import type { Phase, Player, Session } from './types'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function makeRoomCode(): string {
  let code = ''
  for (let i = 0; i < 4; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  return code
}

export function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`
}

export function shuffle<T>(list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Devuelve playerId -> characterId. El culpable SIEMPRE queda asignado a un jugador. */
export function assignCharacters(
  players: Player[],
  chars: Character[],
  culpritId: string,
  choices: Record<string, string>,
): Record<string, string> {
  const result: Record<string, string> = {}
  const taken = new Set<string>()
  const valid = new Set(chars.map((c) => c.id))

  for (const p of players) {
    const wanted = choices[p.id]
    if (wanted && valid.has(wanted) && !taken.has(wanted)) {
      result[p.id] = wanted
      taken.add(wanted)
    }
  }

  if (culpritId && !taken.has(culpritId) && players.length > 0) {
    const free = players.filter((p) => result[p.id] === undefined)
    const pool = free.length > 0 ? free : players
    const target = pool[Math.floor(Math.random() * pool.length)]
    const previous = result[target.id]
    if (previous) taken.delete(previous)
    result[target.id] = culpritId
    taken.add(culpritId)
  }

  const rest = shuffle(chars.filter((c) => !taken.has(c.id)))
  for (const p of players) {
    if (result[p.id] === undefined) {
      const next = rest.pop()
      if (next) result[p.id] = next.id
    }
  }
  return result
}

/** Equipos de a dos al azar. Devuelve playerId -> teamId. */
export function assignTeams(players: Player[]): Record<string, string> {
  const count = Math.max(1, Math.ceil(players.length / 2))
  const result: Record<string, string> = {}
  shuffle(players).forEach((p, i) => {
    result[p.id] = `team_${i % count}`
  })
  return result
}

export function roundNumberOf(phase: Phase): 0 | 1 | 2 | 3 {
  switch (phase) {
    case 'r1_alibis':
      return 1
    case 'r2_evidence':
      return 2
    case 'r3_accusation':
    case 'verdict':
    case 'reveal':
      return 3
    default:
      return 0
  }
}

export function sortedStages(c: MysteryCase): Stage[] {
  return [...c.board.stages].sort((a, b) => a.order - b.order)
}

function stagesVisible(c: MysteryCase, s: Session): Stage[] {
  const stages = sortedStages(c)
  return s.phase === 'investigation' ? stages.slice(0, s.stageIndex + 1) : stages
}

export function visibleClues(c: MysteryCase, s: Session, viewer: Player | undefined): Clue[] {
  if (c.kind === 'free') {
    // En el orden en que se fueron destapando (la más nueva queda al final).
    const order = s.releasedClueIds ?? []
    const rank = new Map(order.map((id, i) => [id, i]))
    return c.clues
      .filter((cl) => rank.has(cl.id))
      .sort((a, b) => rank.get(a.id)! - rank.get(b.id)!)
      .filter((cl) => {
      const priv = cl.unlock.privateTo ?? []
      if (priv.length === 0) return true
      if (s.sharedClueIds.includes(cl.id)) return true
      return !!viewer?.characterId && priv.includes(viewer.characterId)
      })
  }
  if (s.mode === 'B') {
    const ids = new Set(stagesVisible(c, s).flatMap((st) => st.clueIds))
    return c.clues.filter((cl) => ids.has(cl.id))
  }
  const round = roundNumberOf(s.phase)
  return c.clues.filter((cl) => {
    if (cl.unlock.round > round) return false
    const priv = cl.unlock.privateTo ?? []
    if (priv.length === 0) return true
    if (s.sharedClueIds.includes(cl.id)) return true
    return !!viewer?.characterId && priv.includes(viewer.characterId)
  })
}

export function visibleDocuments(c: MysteryCase, s: Session) {
  const ids = new Set(stagesVisible(c, s).flatMap((st) => st.documentIds))
  return c.documents.filter((d) => ids.has(d.id))
}

export function ownerOf(s: Session, p: Player): string {
  return s.mode === 'B' && s.teamsEnabled && p.teamId ? p.teamId : p.id
}

export function ownerIds(s: Session): string[] {
  return Array.from(new Set(s.players.map((p) => ownerOf(s, p))))
}

export function ownerLabel(s: Session, ownerId: string): string {
  const player = s.players.find((p) => p.id === ownerId)
  if (player) return player.nick
  const match = /^team_(\d+)$/.exec(ownerId)
  if (!match) return ownerId
  const members = s.players.filter((p) => p.teamId === ownerId).map((p) => p.nick)
  return `Equipo ${Number(match[1]) + 1} (${members.join(', ')})`
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
