import type { Character, FreeGroup, FreeQuestion, MysteryCase } from './caseTypes'
import { ownerIds } from './gameLogic'
import type { ScoreResult } from './scoring'
import type { Results, Session, Verdict } from './types'

export const groupsOf = (c: MysteryCase, characterId: string | undefined): FreeGroup[] =>
  characterId ? (c.free?.groups ?? []).filter((g) => g.memberIds.includes(characterId)) : []

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))

/** ¿Acertó la pregunta completa? */
export function isExact(correct: string[], given: string[] | undefined): boolean {
  return !!given && sameSet([...new Set(given)], correct)
}

/** Puntos de una pregunta. En «characters» se da crédito parcial: aciertos menos errores, sobre el total pedido. */
export function questionPoints(q: FreeQuestion, correct: string[], given: string[] | undefined): number {
  if (!given || given.length === 0) return 0
  if (isExact(correct, given)) return q.points
  if (q.type !== 'characters') return 0
  const hits = given.filter((id) => correct.includes(id)).length
  const wrong = given.length - hits
  return Math.max(0, Math.round((q.points * (hits - wrong)) / correct.length))
}

function evaluateAuto(
  c: MysteryCase,
  session: Session,
  results: Results | undefined,
  ownerId: string,
  character: Character,
  check: NonNullable<Character['dossier']['objectives'][number]['autoCheck']>,
): boolean {
  const free = c.free!
  const q = free.ballot.find((x) => x.id === check.questionId)
  if (!q) return false
  const correct = free.answers[q.id] ?? []
  const myGroupIds = new Set(groupsOf(c, character.id).map((g) => g.id))
  const others = ownerIds(session).filter((id) => {
    if (id === ownerId) return false
    if (!check.excludeOwnGroup || myGroupIds.size === 0) return true
    const ch = session.players.find((p) => p.id === id)?.characterId
    return !groupsOf(c, ch).some((g) => myGroupIds.has(g.id))
  })
  const anyRight = others.some((id) => isExact(correct, results?.verdicts[id]?.answers?.[q.id]))
  return check.rule === 'nobody_correct' ? !anyRight : anyRight
}

export interface FreeScore extends ScoreResult {
  objectives: { id: string; text: string; ok: boolean; auto: boolean; points: number }[]
}

export function scoreFree(c: MysteryCase, session: Session, results: Results | undefined, ownerId: string): FreeScore {
  const free = c.free!
  const verdict: Verdict | undefined = results?.verdicts[ownerId]
  const lines: ScoreResult['lines'] = []
  for (const q of free.ballot) {
    if (verdict) lines.push({ label: q.text, points: questionPoints(q, free.answers[q.id] ?? [], verdict.answers?.[q.id]) })
  }
  const player = session.players.find((p) => p.id === ownerId)
  const ch = c.characters.find((x) => x.id === player?.characterId)
  const done = results?.objectives[ownerId] ?? []
  const objectives: FreeScore['objectives'] = []
  for (const o of ch?.dossier.objectives ?? []) {
    const auto = !!o.autoCheck
    const ok = o.autoCheck ? evaluateAuto(c, session, results, ownerId, ch!, o.autoCheck) : done.includes(o.id)
    objectives.push({ id: o.id, text: o.text, ok, auto, points: ok ? o.points : 0 })
    lines.push({ label: `Objetivo: ${o.text}`, points: ok ? o.points : 0 })
  }
  const total = Math.max(0, lines.reduce((n, l) => n + l.points, 0))
  return { total, lines, sealed: !!verdict, objectives }
}
