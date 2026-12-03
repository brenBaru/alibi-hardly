import type { CaseManifestEntry, MysteryCase } from './caseTypes'

/** Los casos propios se identifican con este prefijo en `session.caseFile`. */
export const CUSTOM_PREFIX = 'custom:'
export const isCustomFile = (file: string | undefined): boolean => !!file && file.startsWith(CUSTOM_PREFIX)

const KEY = 'alibi-hardly-casos-propios'
export const MAX_CASE_BYTES = 1_500_000

export interface CustomCaseRecord {
  entry: CaseManifestEntry
  data: MysteryCase
}

export function entryFor(data: MysteryCase): CaseManifestEntry {
  const { min, max } = data.meta.players
  return {
    id: data.id,
    file: `${CUSTOM_PREFIX}${data.id}`,
    title: data.meta.title,
    tagline: data.meta.tagline,
    players: min === max ? `${min}` : `${min} a ${max}`,
    durationMin: data.meta.durationMin,
    custom: true,
  }
}

function read(): MysteryCase[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    const list: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? (list as MysteryCase[]) : []
  } catch {
    return []
  }
}

function write(list: MysteryCase[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

export function listCustomCases(): CustomCaseRecord[] {
  return read().map((data) => ({ entry: entryFor(data), data }))
}

/** Guarda (o reemplaza si ya existía el mismo id). Devuelve false si el navegador no tiene lugar. */
export function saveCustomCase(data: MysteryCase): boolean {
  return write([...read().filter((c) => c.id !== data.id), data])
}

export function removeCustomCase(id: string): void {
  write(read().filter((c) => c.id !== id))
}
