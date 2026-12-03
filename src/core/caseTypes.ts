export interface Statement {
  id: string
  from: string
  to: string
  locationId: string
  claimedActivity: string
  isTrue: boolean
  trueActivity?: string
  trueLocationId?: string
  witnessIds?: string[]
  isPublic?: boolean
}

export interface Observation {
  id: string
  time: string
  aboutCharacterId: string
  locationId: string
  text: string
}

export interface Objective {
  id: string
  type: 'social' | 'deception' | 'negotiation' | 'discovery'
  text: string
  successCondition?: string
  points: number
}

export interface Character {
  id: string
  name: string
  role: string
  age?: number
  avatar: { emoji: string; color: string }
  publicBio: string
  dossier: {
    secretIdentity: string
    schedule: Statement[]
    observations: Observation[]
    objectives: Objective[]
  }
}

export interface Location {
  id: string
  name: string
  description?: string
  icon?: string
}

export type ClueType = 'physical' | 'testimony' | 'document' | 'digital' | 'forensic'

export interface Clue {
  id: string
  title: string
  type: ClueType
  text: string
  tags?: string[]
  relatedCharacterIds?: string[]
  timeRef?: string
  locationId?: string
  isRedHerring: boolean
  refutesStatementIds?: string[]
  supportsFacts?: ('culprit' | 'method' | 'motive')[]
  unlock: { round: 1 | 2 | 3; privateTo?: string[] }
}

export interface DocMessage {
  fromCharacterId: string
  toCharacterId?: string
  time: string
  text: string
}

export interface CaseDocument {
  id: string
  kind: 'chat' | 'note' | 'receipt' | 'email' | 'photo_caption' | 'log'
  title: string
  clueId?: string
  content: { text?: string; messages?: DocMessage[] }
}

export type ActionKey = 'notebook' | 'stamp_liar' | 'share_clue' | 'private_chat_irl' | 'final_verdict'

export interface Round {
  number: 1 | 2 | 3
  key: 'alibis' | 'new_evidence' | 'final_accusation'
  title: string
  durationMin: number
  hostScript: string
  globalClueIds: string[]
  privateClueGrants?: { characterId: string; clueId: string }[]
  prompts: string[]
  allowedActions: ActionKey[]
}

export interface Stage {
  id: string
  order: number
  title: string
  briefing?: string
  clueIds: string[]
  documentIds: string[]
}

export interface Option {
  id: string
  label: string
}

export interface Solution {
  culpritId: string
  method: Option
  motive: Option
  keyClueId: string
  verdictOptions: { methods: Option[]; motives: Option[]; keyClueIds: string[] }
  steps: { order: number; text: string; clueIds: string[] }[]
  lies: { characterId: string; statementId: string; whyTheyLied: string; refutedByClueIds: string[] }[]
  redHerringNotes: { clueId: string; explanation: string }[]
  scoring: {
    culprit: number
    method: number
    motive: number
    keyClue: number
    correctLiarStamp: number
    wrongLiarStamp: number
  }
}

export interface MysteryCase {
  schemaVersion: string
  id: string
  meta: {
    title: string
    tagline: string
    fileNumber?: string
    setting: string
    intro: string
    language: string
    players: { min: number; max: number }
    durationMin: number
    difficulty: 'easy' | 'medium' | 'hard'
    contentWarnings?: string[]
    timeframe: { start: string; end: string; crimeWindow: { from: string; to: string } }
  }
  locations: Location[]
  characters: Character[]
  clues: Clue[]
  documents: CaseDocument[]
  rounds: Round[]
  board: { stages: Stage[] }
  solution: Solution
}

export interface CaseManifestEntry {
  id: string
  file: string
  title: string
  tagline: string
  players: string
  durationMin: number
  /** true si el caso lo cargó la persona desde un archivo (no viene con la app). */
  custom?: boolean
}
