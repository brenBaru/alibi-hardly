import type { MysteryCase } from './caseTypes'

/**
 * Reparto de un «Juego de rol» cuando hay menos jugadores que personajes:
 * elige qué personajes se juegan para que los aliados, cómplices y parejas queden completos
 * y no falte quien tiene la respuesta de la papeleta.
 */
export interface CastReport {
  /** Grupos secretos con algunos integrantes en juego y otros no (pierden la gracia). */
  brokenGroups: { id: string; name: string; present: string[]; missing: string[] }[]
  /** Personajes que son respuesta correcta de una pregunta y no juega nadie. */
  missingAnswers: { name: string; question: string }[]
  /** Pistas privadas que no le llegan a nadie porque su destinatario no juega. */
  lostClues: string[]
  /** Quiénes no se juegan. */
  out: string[]
}

const nameOf = (c: MysteryCase, id: string) => c.characters.find((x) => x.id === id)?.name ?? id

export function castReport(c: MysteryCase, cast: Iterable<string>): CastReport {
  const free = c.free
  const inCast = new Set(cast)
  const rep: CastReport = { brokenGroups: [], missingAnswers: [], lostClues: [], out: c.characters.filter((x) => !inCast.has(x.id)).map((x) => x.name) }
  if (!free) return rep
  for (const g of free.groups) {
    const present = g.memberIds.filter((m) => inCast.has(m))
    if (present.length > 0 && present.length < g.memberIds.length) {
      rep.brokenGroups.push({ id: g.id, name: g.name, present: present.map((m) => nameOf(c, m)), missing: g.memberIds.filter((m) => !inCast.has(m)).map((m) => nameOf(c, m)) })
    }
  }
  const people = new Set(c.characters.map((x) => x.id))
  for (const q of free.ballot) {
    if (q.type === 'choice') continue
    for (const id of free.answers[q.id] ?? []) {
      if (people.has(id) && !inCast.has(id)) rep.missingAnswers.push({ name: nameOf(c, id), question: q.text })
    }
  }
  for (const cl of c.clues) {
    const to = cl.unlock.privateTo ?? []
    if (to.length > 0 && to.every((id) => !inCast.has(id))) rep.lostClues.push(cl.title)
  }
  return rep
}

export const castIsClean = (r: CastReport): boolean => r.brokenGroups.length === 0 && r.missingAnswers.length === 0

/** Puntaje de un reparto: más alto es mejor. */
function score(c: MysteryCase, inCast: Set<string>): number {
  const free = c.free!
  let s = 0
  for (const g of free.groups) {
    const k = g.memberIds.filter((m) => inCast.has(m)).length
    if (k === g.memberIds.length) s += 10 * g.memberIds.length
    else if (k > 0) s -= 14 * k
  }
  for (const q of free.ballot) {
    if (q.type === 'choice') continue
    // Sin el culpable (o quien tiene la respuesta) la papeleta no se puede resolver: pesa más que un grupo completo.
    for (const id of free.answers[q.id] ?? []) if (inCast.has(id)) s += q.type === 'character' ? 60 : 16
  }
  for (const cl of c.clues) {
    const to = cl.unlock.privateTo ?? []
    if (to.length > 0 && to.some((id) => inCast.has(id))) s += 1
  }
  return s
}

/**
 * Los `n` personajes que se van a jugar. `forced` son los que ya eligieron a mano o por nombre real: siempre entran.
 * Con muchos personajes (más de 16) usa un método goloso; si no, revisa todas las combinaciones.
 */
export function bestCast(c: MysteryCase, n: number, forced: string[] = []): string[] {
  const ids = c.characters.map((x) => x.id)
  if (!c.free || n >= ids.length) return ids
  const must = [...new Set(forced.filter((id) => ids.includes(id)))].slice(0, n)
  const pool = ids.filter((id) => !must.includes(id))
  const need = n - must.length
  let best: string[] = []
  let bestScore = -Infinity
  if (ids.length <= 16) {
    const take = (start: number, picked: string[]) => {
      if (picked.length === need) {
        const cast = new Set([...must, ...picked])
        const sc = score(c, cast)
        if (sc > bestScore) {
          bestScore = sc
          best = picked.slice()
        }
        return
      }
      for (let i = start; i <= pool.length - (need - picked.length); i++) {
        picked.push(pool[i]!)
        take(i + 1, picked)
        picked.pop()
      }
    }
    take(0, [])
  } else {
    const cast = new Set(must)
    while (cast.size < n) {
      let pick = ''
      let top = -Infinity
      for (const id of pool) {
        if (cast.has(id)) continue
        const sc = score(c, new Set([...cast, id]))
        if (sc > top) {
          top = sc
          pick = id
        }
      }
      cast.add(pick)
    }
    best = [...cast].filter((id) => !must.includes(id))
  }
  const chosen = new Set([...must, ...best])
  return ids.filter((id) => chosen.has(id))
}
