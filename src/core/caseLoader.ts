import type { CaseManifestEntry, MysteryCase } from './caseTypes'
import { normalizeFree } from './freeCase'

const base = () => import.meta.env.BASE_URL

export async function loadManifest(): Promise<CaseManifestEntry[]> {
  const res = await fetch(`${base()}cases/index.json`)
  if (!res.ok) throw new Error('No se pudo cargar la lista de casos (cases/index.json).')
  return (await res.json()) as CaseManifestEntry[]
}

export async function loadCase(file: string): Promise<MysteryCase> {
  const res = await fetch(`${base()}cases/${file}`)
  if (!res.ok) throw new Error(`No se pudo cargar el caso «${file}».`)
  const data: unknown = await res.json()
  if ((data as { kind?: string } | null)?.kind === 'free') return normalizeFree(data)
  assertCase(data)
  return data
}

function assertCase(x: unknown): asserts x is MysteryCase {
  const c = x as Partial<MysteryCase> | null
  const ok =
    !!c &&
    typeof c.id === 'string' &&
    !!c.meta &&
    Array.isArray(c.locations) &&
    Array.isArray(c.characters) &&
    Array.isArray(c.clues) &&
    Array.isArray(c.documents) &&
    Array.isArray(c.rounds) &&
    c.rounds.length === 3 &&
    !!c.board &&
    Array.isArray(c.board.stages) &&
    !!c.solution
  if (!ok) throw new Error('El archivo del caso está incompleto o dañado.')
}
