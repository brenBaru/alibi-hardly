import type { Character, Clue, FreeBlock, MysteryCase } from './caseTypes'

/** Lo que escribe quien arma una «Partida libre» (el archivo .json). */
interface RawDrop {
  id: string
  atMin: number
  title: string
  text: string
  to?: 'all' | string[]
}
interface RawStage {
  id: string
  title: string
  briefing?: string
  durationMin: number
  prompts?: string[]
  drops?: RawDrop[]
}
interface RawCharacter {
  id: string
  name: string
  realName?: string
  role: string
  age?: number
  publicBio: string
  avatar?: { emoji?: string; color?: string; image?: string }
  sections: { title: string; text: string }[]
  objectives?: Character['dossier']['objectives']
}
interface RawFree {
  schemaVersion?: string
  id: string
  meta: { title: string; genre?: string; tagline?: string; setting?: string; intro: string; language?: string; players: { min: number; max: number }; durationMin?: number }
  characters: RawCharacter[]
  groups?: FreeBlock['groups']
  stages: RawStage[]
  ballot: FreeBlock['ballot']
  answers: FreeBlock['answers']
  reveal: { title?: string; text: string }
}

const COLORS = ['#b45309', '#1d4ed8', '#be123c', '#047857', '#6d28d9', '#0e7490', '#a16207', '#9d174d', '#374151', '#15803d', '#c2410c', '#4338ca']

export const isFree = (c: Pick<MysteryCase, 'kind'> | null | undefined): boolean => c?.kind === 'free'

/** Convierte el formato libre en un `MysteryCase` completo: el resto de la app no necesita saber de dónde vino. Es idempotente. */
export function normalizeFree(input: unknown): MysteryCase {
  const existing = input as MysteryCase
  if (existing.kind === 'free' && existing.free) return existing
  const raw = input as RawFree

  const clues: Clue[] = []
  const stages = raw.stages.map((st) => ({
    id: st.id,
    title: st.title,
    briefing: st.briefing,
    durationMin: st.durationMin,
    prompts: st.prompts ?? [],
    drops: (st.drops ?? []).map((d) => {
      clues.push({
        id: d.id,
        title: d.title,
        type: 'document',
        text: d.text,
        isRedHerring: false,
        unlock: { round: 1, ...(Array.isArray(d.to) ? { privateTo: d.to } : {}) },
      })
      return { clueId: d.id, atMin: d.atMin }
    }),
  }))

  const characters: Character[] = raw.characters.map((ch, i) => ({
    id: ch.id,
    name: ch.name,
    role: ch.role,
    ...(ch.age === undefined ? {} : { age: ch.age }),
    ...(ch.realName ? { realName: ch.realName } : {}),
    avatar: { emoji: ch.avatar?.emoji ?? '🎭', color: ch.avatar?.color ?? COLORS[i % COLORS.length], ...(ch.avatar?.image ? { image: ch.avatar.image } : {}) },
    publicBio: ch.publicBio,
    dossier: {
      secretIdentity: ch.sections.map((s) => `${s.title}\n${s.text}`).join('\n\n'),
      schedule: [],
      observations: [],
      objectives: ch.objectives ?? [],
      sections: ch.sections,
    },
  }))

  const total = stages.reduce((n, s) => n + s.durationMin, 0)
  return {
    schemaVersion: raw.schemaVersion ?? '2.0.0',
    id: raw.id,
    kind: 'free',
    meta: {
      title: raw.meta.title,
      tagline: raw.meta.tagline ?? '',
      ...(raw.meta.genre ? { genre: raw.meta.genre } : {}),
      setting: raw.meta.setting ?? '',
      intro: raw.meta.intro,
      language: raw.meta.language ?? 'es',
      players: raw.meta.players,
      durationMin: raw.meta.durationMin ?? total,
      difficulty: 'medium',
      timeframe: { start: '00:00', end: '00:00', crimeWindow: { from: '00:00', to: '00:00' } },
    },
    locations: [],
    characters,
    clues,
    documents: [],
    rounds: [],
    board: { stages: [] },
    solution: {
      culpritId: '',
      method: { id: '', label: '' },
      motive: { id: '', label: '' },
      keyClueId: '',
      verdictOptions: { methods: [], motives: [], keyClueIds: [] },
      steps: [],
      lies: [],
      redHerringNotes: [],
      scoring: { culprit: 0, method: 0, motive: 0, keyClue: 0, correctLiarStamp: 0, wrongLiarStamp: 0 },
    },
    free: {
      stages,
      groups: raw.groups ?? [],
      ballot: raw.ballot,
      answers: raw.answers,
      reveal: { title: raw.reveal.title ?? 'La verdad', text: raw.reveal.text },
    },
  }
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

/** playerId -> characterId cuando el nombre con que entró el jugador coincide con el «realName» de un personaje. */
export function matchByRealName(players: { id: string; nick: string }[], chars: Character[]): Record<string, string> {
  const out: Record<string, string> = {}
  const taken = new Set<string>()
  for (const p of players) {
    const nick = fold(p.nick)
    if (!nick) continue
    const hit = chars.find((c) => c.realName && !taken.has(c.id) && fold(c.realName) === nick)
    if (hit) {
      out[p.id] = hit.id
      taken.add(hit.id)
    }
  }
  return out
}
