import type { CaseDocument, Character, Clue, MysteryCase, Statement } from './caseTypes'
import { visibleClues, visibleDocuments } from './gameLogic'
import type { Session } from './types'

/**
 * Anti-spoiler. Los invitados NUNCA reciben el caso completo mientras se juega:
 *  - «esqueleto»: lo público (personajes sin secretos, lugares, rondas sin guion del anfitrión, opciones del veredicto).
 *  - «paquete público»: solo las pistas y documentos que ya se destaparon, viaja dentro de la sesión.
 *  - «kit privado»: el dossier completo de SU personaje y sus pistas privadas, cifrado solo para su celular.
 *  - el caso completo recién llega en la revelación.
 */

export interface PrivateKit {
  character: Character
  clues: Clue[]
}

export interface PublicBundle {
  clues: Clue[]
  documents: CaseDocument[]
}

/** Quita lo que delata si una pista es verdadera, engañosa o a quién refuta. */
export function stripClue(c: Clue): Clue {
  const { refutesStatementIds: _r, supportsFacts: _s, ...rest } = c
  void _r
  void _s
  return { ...rest, isRedHerring: false }
}

/** Lo que cualquiera puede saber de una declaración ajena: solo lo que dijo, sin si es verdad. */
function publicStatement(s: Statement): Statement {
  return {
    id: s.id,
    from: s.from,
    to: s.to,
    locationId: s.locationId,
    claimedActivity: s.claimedActivity,
    isTrue: true,
    ...(s.isPublic === undefined ? {} : { isPublic: s.isPublic }),
  }
}

export function publicSkeleton(c: MysteryCase): MysteryCase {
  return {
    ...c,
    characters: c.characters.map((ch) => ({
      ...ch,
      dossier: {
        secretIdentity: '',
        schedule: ch.dossier.schedule.filter((s) => s.isPublic !== false).map(publicStatement),
        observations: [],
        objectives: [],
      },
    })),
    clues: [],
    documents: [],
    rounds: c.rounds.map((r) => ({ ...r, hostScript: '', globalClueIds: [], privateClueGrants: [] })),
    board: { stages: c.board.stages.map((s) => ({ ...s, clueIds: [], documentIds: [] })) },
    solution: {
      culpritId: '',
      method: { id: '', label: '' },
      motive: { id: '', label: '' },
      keyClueId: '',
      verdictOptions: c.solution.verdictOptions,
      steps: [],
      lies: [],
      redHerringNotes: [],
      scoring: { culprit: 0, method: 0, motive: 0, keyClue: 0, correctLiarStamp: 0, wrongLiarStamp: 0 },
    },
  }
}

/** Pistas y documentos que ya se pueden ver en este momento de la partida. */
export function publicBundle(c: MysteryCase, s: Session): PublicBundle {
  return {
    clues: visibleClues(c, s, undefined).map(stripClue),
    documents: s.mode === 'B' ? visibleDocuments(c, s) : [],
  }
}

export function privateKit(c: MysteryCase, characterId: string): PrivateKit | null {
  const character = c.characters.find((ch) => ch.id === characterId)
  if (!character) return null
  return {
    character,
    clues: c.clues.filter((cl) => (cl.unlock.privateTo ?? []).includes(characterId)).map(stripClue),
  }
}

/** Arma el caso que ve un invitado: esqueleto + lo destapado + su kit (o el caso completo si ya es la revelación). */
export function assembleGuestCase(base: MysteryCase, kit: PrivateKit | null, session: Session, full: boolean): MysteryCase {
  if (full) return base
  const clues = new Map<string, Clue>()
  for (const cl of kit?.clues ?? []) clues.set(cl.id, cl)
  for (const cl of session.pub?.clues ?? []) clues.set(cl.id, cl)
  return {
    ...base,
    characters: base.characters.map((ch) => (kit && kit.character.id === ch.id ? kit.character : ch)),
    clues: [...clues.values()],
    documents: session.pub?.documents ?? [],
  }
}
