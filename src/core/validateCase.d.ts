import type { MysteryCase } from './caseTypes'

export interface CaseSummary {
  title: string
  players: { min: number; max: number }
  characters: number
  maxModeA: number
  maxModeB: number
  clues: number
  documents: number
  lies: number
  durationMin: number
}

export interface ValidationResult {
  errors: string[]
  warnings: string[]
  summary: CaseSummary | null
}

export const ABSOLUTE_MAX_PLAYERS: number
export function validateCase(input: unknown): ValidationResult
/** Máximo real de jugadores. En Modo A cada jugador necesita un personaje propio. */
export function playerCap(caseData: Pick<MysteryCase, 'meta' | 'characters'>, mode: 'A' | 'B'): number
