export type Mode = 'A' | 'B'
export type Mark = 'none' | 'innocent' | 'suspect' | 'liar'

export type Phase =
  | 'lobby'
  | 'r1_alibis'
  | 'r2_evidence'
  | 'r3_accusation'
  | 'investigation'
  | 'verdict'
  | 'reveal'

export interface Player {
  id: string
  nick: string
  characterId?: string
  teamId?: string
  isHost: boolean
}

export interface Session {
  roomCode: string
  caseId: string
  caseFile: string
  mode: Mode
  teamsEnabled: boolean
  phase: Phase
  stageIndex: number
  players: Player[]
  viewerId: string
  sharedClueIds: string[]
  roundEndsAt?: number
}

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
  submittedAt: number
}
