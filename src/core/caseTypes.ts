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
  /** Solo en «Partida libre»: se corrige solo mirando la papeleta final. */
  autoCheck?: AutoCheck
}

/**
 * «nobody_correct»: ningún jugador (fuera de mi grupo, si excludeOwnGroup) acertó la pregunta.
 * «anyone_correct»: al menos un jugador (fuera de mi grupo, si excludeOwnGroup) acertó la pregunta.
 */
export interface AutoCheck {
  questionId: string
  rule: 'nobody_correct' | 'anyone_correct'
  excludeOwnGroup?: boolean
}

export interface Character {
  id: string
  name: string
  role: string
  age?: number
  avatar: { emoji: string; color: string; image?: string }
  publicBio: string
  /** Solo en «Partida libre»: nombre de la persona real que lo juega (para asignarlo solo al entrar). */
  realName?: string
  dossier: {
    secretIdentity: string
    schedule: Statement[]
    observations: Observation[]
    objectives: Objective[]
    /** Solo en «Partida libre»: secciones de la ficha (Quién sos, Tu historia, Lo que sabés, Tu secreto…). */
    sections?: { title: string; text: string }[]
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

/** ---------- «Partida libre» (formato flexible: robos, secretos, alianzas, fiestas de rol…) ---------- */
export interface FreeDrop {
  clueId: string
  /** Minuto de la etapa en que se destapa (0 = al empezar). */
  atMin: number
}

export interface FreeStage {
  id: string
  title: string
  briefing?: string
  durationMin: number
  prompts: string[]
  drops: FreeDrop[]
}

export interface FreeGroup {
  id: string
  name: string
  memberIds: string[]
  /** Lo que saben en común (lo ven solo sus miembros). */
  text: string
}

export interface FreeQuestion {
  id: string
  text: string
  /** character: elegir 1 personaje · characters: elegir `count` personajes · choice: elegir 1 opción de la lista. */
  type: 'character' | 'characters' | 'choice'
  options?: Option[]
  count?: number
  points: number
}

export interface FreeBlock {
  stages: FreeStage[]
  groups: FreeGroup[]
  ballot: FreeQuestion[]
  /** pregunta -> ids correctos (personajes u opciones). Solo viaja a los invitados en la revelación. */
  answers: Record<string, string[]>
  reveal: { title: string; text: string }
}

export interface MysteryCase {
  schemaVersion: string
  id: string
  /** «free» = Partida libre. Si falta, es el formato de misterio de siempre. */
  kind?: 'mystery' | 'free'
  free?: FreeBlock
  meta: {
    title: string
    tagline: string
    fileNumber?: string
    /** Juego de rol: tipo de caso, solo para mostrar (robo, asesinato, fiesta…). */
    genre?: string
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
  /** true si es un «Juego de rol» (no un misterio clásico). */
  rol?: boolean
}
