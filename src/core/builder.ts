import { validateCase } from './validateCase.js'
import type { CaseSummary } from './validateCase.js'
import type { FreeQuestion, Objective } from './caseTypes'
import { bestCast, castReport } from './cast'
import { normalizeFree } from './freeCase'

/**
 * Borrador de un «Juego de rol» tal como lo edita el asistente «Armar mi caso».
 * Se convierte al formato .json del caso (el mismo que se puede cargar a mano) con `draftToRaw`.
 */
export type QType = FreeQuestion['type']
export type ObjType = Objective['type']

export interface DObj {
  id: string
  text: string
  points: number
  type: ObjType
  /** Se corrige solo mirando una pregunta de la papeleta. */
  auto: { questionId: string; rule: 'nobody_correct' | 'anyone_correct' } | null
}
export interface DChar {
  id: string
  name: string
  realName: string
  role: string
  emoji: string
  image: string
  publicBio: string
  sections: { title: string; text: string }[]
  objectives: DObj[]
}
export interface DGroup {
  id: string
  name: string
  memberIds: string[]
  text: string
}
export interface DDrop {
  id: string
  atMin: number
  title: string
  text: string
  to: 'all' | string[]
}
export interface DStage {
  id: string
  title: string
  briefing: string
  durationMin: number
  /** Una consigna por línea. */
  prompts: string
  drops: DDrop[]
}
export interface DQuestion {
  id: string
  text: string
  type: QType
  points: number
  count: number
  options: { id: string; label: string }[]
  answer: string[]
}
export interface Draft {
  draftId: string
  caseId: string
  title: string
  genre: string
  tagline: string
  setting: string
  intro: string
  minPlayers: number
  characters: DChar[]
  groups: DGroup[]
  stages: DStage[]
  ballot: DQuestion[]
  revealTitle: string
  revealText: string
  updatedAt: number
}

let counter = 0
/** Id corto y único, solo con letras minúsculas, números y guion bajo. */
export const uid = (prefix: string): string => `${prefix}_${Math.random().toString(36).slice(2, 6)}${(counter++).toString(36)}`

export const slug = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24)

export const SECTION_TITLES = ['Quién sos', 'Tu historia', 'Lo que sabés', 'Tu secreto']

export const emptyChar = (name = ''): DChar => ({
  id: uid(slug(name) || 'pj'),
  name,
  realName: '',
  role: '',
  emoji: '🎭',
  image: '',
  publicBio: '',
  sections: SECTION_TITLES.map((title) => ({ title, text: '' })),
  objectives: [],
})
export const emptyObjective = (): DObj => ({ id: uid('obj'), text: '', points: 10, type: 'social', auto: null })
export const emptyGroup = (): DGroup => ({ id: uid('grupo'), name: '', memberIds: [], text: '' })
export const emptyDrop = (atMin = 0): DDrop => ({ id: uid('pista'), atMin, title: '', text: '', to: 'all' })
export const emptyStage = (n: number): DStage => ({ id: uid('etapa'), title: `Etapa ${n}`, briefing: '', durationMin: 15, prompts: '', drops: [] })
export const emptyQuestion = (type: QType = 'character'): DQuestion => ({
  id: uid('q'),
  text: '',
  type,
  points: 20,
  count: 2,
  options: type === 'choice' ? [emptyOption(), emptyOption()] : [],
  answer: [],
})
export const emptyOption = () => ({ id: uid('op'), label: '' })

export function emptyDraft(): Draft {
  return {
    draftId: uid('borrador'),
    caseId: uid('mi_caso'),
    title: '',
    genre: 'misterio',
    tagline: '',
    setting: '',
    intro: '',
    minPlayers: 4,
    characters: [emptyChar(), emptyChar()],
    groups: [],
    stages: [emptyStage(1)],
    ballot: [emptyQuestion()],
    revealTitle: 'La verdad',
    revealText: '',
    updatedAt: Date.now(),
  }
}

export const totalMinutes = (d: Draft): number => d.stages.reduce((n, s) => n + (Number(s.durationMin) || 0), 0)

const t = (s: string) => s.trim()

/** Draft -> el .json del caso (formato «Juego de rol»). */
export function draftToRaw(d: Draft): Record<string, unknown> {
  const n = d.characters.length
  const answers: Record<string, string[]> = {}
  for (const q of d.ballot) if (q.answer.length > 0) answers[q.id] = q.answer
  return {
    schemaVersion: '2.0.0',
    kind: 'free',
    id: d.caseId,
    meta: {
      title: t(d.title),
      genre: t(d.genre) || undefined,
      tagline: t(d.tagline) || undefined,
      setting: t(d.setting) || undefined,
      intro: t(d.intro),
      language: 'es',
      players: { min: Math.max(2, Math.min(Number(d.minPlayers) || 2, n)), max: n },
      durationMin: totalMinutes(d) || undefined,
    },
    characters: d.characters.map((c) => ({
      id: c.id,
      name: t(c.name),
      realName: t(c.realName) || undefined,
      role: t(c.role),
      avatar: { emoji: t(c.emoji) || '🎭', image: t(c.image) || undefined },
      publicBio: t(c.publicBio),
      // Las secciones sin texto se omiten (la plantilla trae títulos vacíos de relleno).
      sections: c.sections.filter((s) => t(s.text)).map((s) => ({ title: t(s.title) || 'Más datos', text: t(s.text) })),
      objectives: c.objectives
        .filter((o) => t(o.text))
        .map((o) => ({
          id: o.id,
          type: o.type,
          text: t(o.text),
          points: Number(o.points) || 0,
          autoCheck: o.auto ? { questionId: o.auto.questionId, rule: o.auto.rule, excludeOwnGroup: true } : undefined,
        })),
    })),
    groups: d.groups.map((g) => ({ id: g.id, name: t(g.name), memberIds: g.memberIds, text: t(g.text) })),
    stages: d.stages.map((s) => ({
      id: s.id,
      title: t(s.title),
      briefing: t(s.briefing) || undefined,
      durationMin: Number(s.durationMin) || 0,
      prompts: s.prompts
        .split('\n')
        .map(t)
        .filter(Boolean),
      drops: s.drops.map((x) => ({ id: x.id, atMin: Number(x.atMin) || 0, title: t(x.title), text: t(x.text), to: x.to })),
    })),
    ballot: d.ballot.map((q) => ({
      id: q.id,
      text: t(q.text),
      type: q.type,
      points: Number(q.points) || 0,
      ...(q.type === 'characters' ? { count: Number(q.count) || 0 } : {}),
      ...(q.type === 'choice' ? { options: q.options.map((o) => ({ id: o.id, label: t(o.label) })) } : {}),
    })),
    answers,
    reveal: { title: t(d.revealTitle) || undefined, text: t(d.revealText) },
  }
}

export interface Issue {
  message: string
  /** Paso del asistente (1 a 6) donde se arregla. */
  step: number
}
export interface Review {
  errors: Issue[]
  warnings: Issue[]
  summary: CaseSummary | null
  raw: Record<string, unknown>
}

const HUMAN: [RegExp, string][] = [
  [/reveal\.text es obligatorio \(la explicación final\)\./g, 'Falta escribir qué pasó en realidad (la revelación final).'],
  [/Falta «reveal» \(title y text con la explicación final\)\./g, 'Falta escribir qué pasó en realidad (la revelación final).'],
  [/«name»/g, 'el nombre'],
  [/«role»/g, 'el rol'],
  [/«publicBio»/g, 'la presentación pública'],
  [/«sections»/g, 'las secciones de la ficha'],
  [/«memberIds»/g, 'los integrantes'],
  [/«answers»/g, 'la respuesta correcta'],
  [/«count»/g, 'la cantidad'],
  [/«options»/g, 'las opciones'],
  [/«points»/g, 'los puntos'],
  [/«durationMin»/g, 'la duración'],
  [/«atMin»/g, 'el minuto'],
  [/«text»/g, 'el texto'],
  [/«title»/g, 'el título'],
  [/«ballot»/g, 'la papeleta'],
  [/«stages»/g, 'las etapas'],
  [/«to»/g, 'los destinatarios'],
  [/«type»/g, 'el tipo'],
]
const humanize = (m: string): string => HUMAN.reduce((acc, [re, to]) => acc.replace(re, to), m).replace(/»\/«/g, '» · «')

const STEP_NAMES = ['La historia', 'Los personajes', 'Las fichas', 'Los grupos secretos', 'Etapas y pistas', 'La papeleta final']
export const stepName = (i: number): string => STEP_NAMES[i - 1] ?? ''

/** Corre el validador de siempre sobre el borrador y traduce los mensajes a nombres que se entienden. */
export function reviewDraft(d: Draft): Review {
  const raw = draftToRaw(d)
  // Si falta el título o la introducción el validador corta ahí; se avisa aparte y se sigue revisando lo demás.
  const probe = JSON.parse(JSON.stringify(raw)) as { meta: { title?: string; intro?: string } }
  const own: Issue[] = []
  if (!t(d.title)) own.push({ message: 'Falta el título del caso.', step: 1 })
  if (!t(d.intro)) own.push({ message: 'Falta la introducción: es lo primero que leen todos al empezar.', step: 1 })
  probe.meta.title ||= 'Sin título'
  probe.meta.intro ||= 'Sin introducción'
  const res = validateCase(probe as unknown)
  const labels = new Map<string, { label: string; step: number }>()
  const short = (s: string, fallback: string) => (t(s) ? (t(s).length > 40 ? `${t(s).slice(0, 38)}…` : t(s)) : fallback)
  d.characters.forEach((c, i) => {
    labels.set(c.id, { label: short(c.name, `Personaje ${i + 1}`), step: 3 })
    c.objectives.forEach((o, j) => labels.set(o.id, { label: `objetivo ${j + 1}`, step: 3 }))
  })
  d.groups.forEach((g, i) => labels.set(g.id, { label: short(g.name, `Grupo ${i + 1}`), step: 4 }))
  d.stages.forEach((s, i) => {
    labels.set(s.id, { label: short(s.title, `Etapa ${i + 1}`), step: 5 })
    s.drops.forEach((x, j) => labels.set(x.id, { label: short(x.title, `Pista ${j + 1} de «${short(s.title, `Etapa ${i + 1}`)}»`), step: 5 }))
  })
  d.ballot.forEach((q, i) => {
    labels.set(q.id, { label: short(q.text, `Pregunta ${i + 1}`), step: 6 })
    q.options.forEach((o) => labels.set(o.id, { label: short(o.label, 'una opción'), step: 6 }))
  })
  const ids = [...labels.keys()].sort((a, b) => b.length - a.length)
  const idRe = ids.length ? new RegExp(`(?<![a-z0-9_])(${ids.join('|')})(?![a-z0-9_])`, 'g') : null

  const toIssue = (m: string): Issue => {
    let step = 0
    const message = idRe
      ? m.replace(idRe, (id) => {
          const hit = labels.get(id)!
          if (!step) step = hit.step
          return `«${hit.label}»`
        })
      : m
    if (!step) step = /personaje|jugador|realName|nombre real/i.test(m) ? 2 : /pregunta|papeleta|answers|ballot/i.test(m) ? 6 : /etapa|pista|stages/i.test(m) ? 5 : /grupo/i.test(m) ? 4 : /reveal|explicaci/i.test(m) ? 6 : 1
    const msg = humanize(message)
    if (step === 3 && /el nombre|el rol|la presentación pública|nombre real/.test(msg)) step = 2
    return { message: msg, step }
  }
  const warnings = res.warnings.map(toIssue)
  for (const c of d.characters) {
    if (c.image.trim().startsWith('data:')) warnings.push({ message: `«${c.name || 'Un personaje'}»: la imagen está pegada dentro del caso y lo vuelve muy pesado. Usá una dirección web corta.`, step: 2 })
  }
  if (res.errors.length === 0 && own.length === 0 && res.summary) {
    // ¿Con la cantidad mínima de jugadores se pueden completar los grupos? Si no, se avisa a quien arma el caso.
    const full = normalizeFree(JSON.parse(JSON.stringify(raw)))
    const { min } = full.meta.players
    for (let n = min; n < full.characters.length; n++) {
      const r = castReport(full, bestCast(full, n))
      if (r.brokenGroups.length > 0 || r.missingAnswers.length > 0) {
        const why = [...r.brokenGroups.map((g) => `el grupo «${g.name}» queda incompleto`), ...r.missingAnswers.map((a) => `no juega ${a.name}, que es respuesta de «${a.question}»`)].join(' y ')
        warnings.push({ message: `Con ${n} jugadores ${why}. Subí el mínimo de jugadores o ajustá los grupos.`, step: 1 })
        break
      }
    }
  }
  return { errors: [...own, ...res.errors.map(toIssue)], warnings, summary: res.summary, raw }
}
