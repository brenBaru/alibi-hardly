import type { Solution } from './caseTypes'
import type { Notebook, Verdict } from './types'

export interface ScoreLine {
  label: string
  points: number
}

export interface ScoreResult {
  total: number
  lines: ScoreLine[]
  sealed: boolean
}

export function scoreOwner(
  solution: Solution,
  verdict: Verdict | undefined,
  notebook: Notebook | undefined,
  objectivePoints: number,
): ScoreResult {
  const lines: ScoreLine[] = []
  const sc = solution.scoring

  if (verdict) {
    lines.push({ label: 'Culpable', points: verdict.culpritId === solution.culpritId ? sc.culprit : 0 })
    lines.push({ label: 'Método / arma', points: verdict.methodId === solution.method.id ? sc.method : 0 })
    lines.push({ label: 'Móvil', points: verdict.motiveId === solution.motive.id ? sc.motive : 0 })
    lines.push({ label: 'Prueba clave', points: verdict.keyClueId === solution.keyClueId ? sc.keyClue : 0 })
  }

  const lieIds = new Set(solution.lies.map((l) => l.statementId))
  const stamped = Array.from(new Set((notebook?.liarStamps ?? []).map((s) => s.statementId)))
  const right = stamped.filter((id) => lieIds.has(id)).length
  const wrong = stamped.length - right
  if (right > 0) lines.push({ label: `Sellos «Miente» acertados (${right})`, points: right * sc.correctLiarStamp })
  if (wrong > 0) lines.push({ label: `Sellos «Miente» errados (${wrong})`, points: wrong * sc.wrongLiarStamp })
  if (objectivePoints > 0) lines.push({ label: 'Objetivos secretos', points: objectivePoints })

  const total = Math.max(0, lines.reduce((n, l) => n + l.points, 0))
  return { total, lines, sealed: !!verdict }
}
