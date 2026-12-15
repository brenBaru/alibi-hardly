export type Mode = 'A' | 'B'
export type Mark = 'none' | 'innocent' | 'suspect' | 'liar'

export type Phase =
  | 'lobby'
  | 'r1_alibis'
  | 'r2_evidence'
  | 'r3_accusation'
  | 'investigation'
  | 'play'
  | 'verdict'
  | 'reveal'

export interface Player {
  id: string
  nick: string
  characterId?: string
  teamId?: string
  isHost: boolean
}

import type { CaseDocument, Clue } from './caseTypes'

export interface Notebook {
  marks: Record<string, Mark>
  notes: { id: string; characterId?: string; text: string; ts: number }[]
  liarStamps: { statementId: string; ts: number }[]
}

export interface Verdict {
  playerOrTeamId: string
  culpritId: string
  methodId: string
  motiveId: string
  keyClueId: string
  /** Solo «Partida libre»: respuestas de la papeleta (pregunta -> ids elegidos). */
  answers?: Record<string, string[]>
  submittedAt: number
}

export type VerdictInput = Pick<Verdict, 'culpritId' | 'methodId' | 'motiveId' | 'keyClueId' | 'answers'>

/** Lo necesario para armar el ranking. Solo existe cuando la partida llegó a la revelación. */
export interface Results {
  verdicts: Record<string, Verdict>
  stamps: Record<string, string[]>
  objectives: Record<string, string[]>
}

/** Sesión compartida: la fuente de verdad es el celular del anfitrión. */
export interface Session {
  roomCode: string
  caseId: string
  caseFile: string
  mode: Mode
  teamsEnabled: boolean
  phase: Phase
  stageIndex: number
  players: Player[]
  sharedClueIds: string[]
  sealedOwnerIds: string[]
  roundEndsAt?: number
  /** Si el reloj está en pausa: milisegundos que quedaban al pausar. */
  pausedLeftMs?: number
  /** Partida libre: pistas ya destapadas por horario o a mano. */
  releasedClueIds?: string[]
  /** Partida libre: duración total (ms) de la etapa en curso, incluidas las extensiones. */
  stageTotalMs?: number
  /** Partida libre: minutos de cada etapa, si el anfitrión los cambió. */
  stageMinutes?: number[]
  results?: Results
  /** Pistas y documentos ya destapados (lo único del contenido del caso que viaja a los invitados). */
  pub?: { clues: Clue[]; documents: CaseDocument[] }
}
