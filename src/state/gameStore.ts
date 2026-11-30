import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MysteryCase } from '../core/caseTypes'
import { assignCharacters, assignTeams, makeId, makeRoomCode, ownerIds, shuffle } from '../core/gameLogic'
import type { Mark, Mode, Notebook, Session, Verdict } from '../core/types'

export const emptyNotebook = (): Notebook => ({ marks: {}, notes: [], liarStamps: [] })

const DEMO_NAMES = ['Maca', 'Tomi', 'Cande', 'Fede', 'Sofi', 'Lauti', 'Vero', 'Gonza', 'Pili', 'Mati', 'Nico']

interface GameState {
  session: Session | null
  caseData: MysteryCase | null
  notebooks: Record<string, Notebook>
  verdicts: Record<string, Verdict>
  objectivesDone: Record<string, string[]>

  setCase: (c: MysteryCase) => void
  createSession: (args: {
    caseFile: string
    caseData: MysteryCase
    mode: Mode
    teamsEnabled: boolean
    hostNick: string
  }) => void
  addPlayer: (nick: string) => void
  addDemoPlayers: () => void
  removePlayer: (id: string) => void
  startGame: (choices: Record<string, string>) => void
  setViewer: (id: string) => void
  advance: () => void
  setMark: (ownerId: string, characterId: string, mark: Mark) => void
  addNote: (ownerId: string, text: string, characterId?: string) => void
  removeNote: (ownerId: string, noteId: string) => void
  toggleLiarStamp: (ownerId: string, statementId: string) => void
  shareClue: (clueId: string) => void
  toggleObjective: (playerId: string, objectiveId: string) => void
  sealVerdict: (ownerId: string, v: Pick<Verdict, 'culpritId' | 'methodId' | 'motiveId' | 'keyClueId'>) => void
  fillDemoVerdicts: () => void
  reset: () => void
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      const patchNotebook = (ownerId: string, fn: (nb: Notebook) => Notebook) => {
        const current = get().notebooks[ownerId] ?? emptyNotebook()
        set({ notebooks: { ...get().notebooks, [ownerId]: fn(current) } })
      }

      return {
        session: null,
        caseData: null,
        notebooks: {},
        verdicts: {},
        objectivesDone: {},

        setCase: (c) => set({ caseData: c }),

        createSession: ({ caseFile, caseData, mode, teamsEnabled, hostNick }) => {
          const host = { id: makeId('p'), nick: hostNick.trim() || 'Anfitrión', isHost: true }
          set({
            caseData,
            notebooks: {},
            verdicts: {},
            objectivesDone: {},
            session: {
              roomCode: makeRoomCode(),
              caseId: caseData.id,
              caseFile,
              mode,
              teamsEnabled: mode === 'B' && teamsEnabled,
              phase: 'lobby',
              stageIndex: 0,
              players: [host],
              viewerId: host.id,
              sharedClueIds: [],
            },
          })
        },

        addPlayer: (nick) => {
          const { session, caseData } = get()
          const clean = nick.trim()
          if (!session || !caseData || !clean) return
          if (session.players.length >= caseData.meta.players.max) return
          const player = { id: makeId('p'), nick: clean, isHost: false }
          set({ session: { ...session, players: [...session.players, player] } })
        },

        addDemoPlayers: () => {
          const { session, caseData } = get()
          if (!session || !caseData) return
          const target = Math.min(caseData.meta.players.min, caseData.meta.players.max)
          const used = new Set(session.players.map((p) => p.nick))
          const names = shuffle(DEMO_NAMES).filter((n) => !used.has(n))
          const added = []
          let count = session.players.length
          while (count < target && names.length > 0) {
            added.push({ id: makeId('p'), nick: names.pop() as string, isHost: false })
            count++
          }
          set({ session: { ...session, players: [...session.players, ...added] } })
        },

        removePlayer: (id) => {
          const { session } = get()
          if (!session) return
          const players = session.players.filter((p) => p.id !== id || p.isHost)
          set({ session: { ...session, players } })
        },

        startGame: (choices) => {
          const { session, caseData } = get()
          if (!session || !caseData || session.phase !== 'lobby') return
          let players = session.players
          if (session.mode === 'A') {
            const map = assignCharacters(players, caseData.characters, caseData.solution.culpritId, choices)
            players = players.map((p) => ({ ...p, characterId: map[p.id] }))
          } else if (session.teamsEnabled) {
            const teams = assignTeams(players)
            players = players.map((p) => ({ ...p, teamId: teams[p.id] }))
          }
          const first = caseData.rounds.find((r) => r.number === 1)
          set({
            session: {
              ...session,
              players,
              stageIndex: 0,
              phase: session.mode === 'A' ? 'r1_alibis' : 'investigation',
              roundEndsAt: session.mode === 'A' && first ? Date.now() + first.durationMin * 60000 : undefined,
            },
          })
        },

        setViewer: (id) => {
          const { session } = get()
          if (session) set({ session: { ...session, viewerId: id } })
        },

        advance: () => {
          const { session, caseData } = get()
          if (!session || !caseData) return
          const timer = (n: number) => {
            const r = caseData.rounds.find((x) => x.number === n)
            return r ? Date.now() + r.durationMin * 60000 : undefined
          }
          switch (session.phase) {
            case 'r1_alibis':
              set({ session: { ...session, phase: 'r2_evidence', roundEndsAt: timer(2) } })
              break
            case 'r2_evidence':
              set({ session: { ...session, phase: 'r3_accusation', roundEndsAt: timer(3) } })
              break
            case 'r3_accusation':
              set({ session: { ...session, phase: 'verdict', roundEndsAt: undefined } })
              break
            case 'investigation':
              if (session.stageIndex < caseData.board.stages.length - 1) {
                set({ session: { ...session, stageIndex: session.stageIndex + 1 } })
              } else {
                set({ session: { ...session, phase: 'verdict' } })
              }
              break
            case 'verdict':
              set({ session: { ...session, phase: 'reveal' } })
              break
            default:
              break
          }
        },

        setMark: (ownerId, characterId, mark) =>
          patchNotebook(ownerId, (nb) => ({ ...nb, marks: { ...nb.marks, [characterId]: mark } })),

        addNote: (ownerId, text, characterId) => {
          const clean = text.trim()
          if (!clean) return
          patchNotebook(ownerId, (nb) => ({
            ...nb,
            notes: [{ id: makeId('n'), characterId, text: clean, ts: Date.now() }, ...nb.notes],
          }))
        },

        removeNote: (ownerId, noteId) =>
          patchNotebook(ownerId, (nb) => ({ ...nb, notes: nb.notes.filter((n) => n.id !== noteId) })),

        toggleLiarStamp: (ownerId, statementId) =>
          patchNotebook(ownerId, (nb) => {
            const has = nb.liarStamps.some((s) => s.statementId === statementId)
            return {
              ...nb,
              liarStamps: has
                ? nb.liarStamps.filter((s) => s.statementId !== statementId)
                : [...nb.liarStamps, { statementId, ts: Date.now() }],
            }
          }),

        shareClue: (clueId) => {
          const { session } = get()
          if (!session || session.sharedClueIds.includes(clueId)) return
          set({ session: { ...session, sharedClueIds: [...session.sharedClueIds, clueId] } })
        },

        toggleObjective: (playerId, objectiveId) => {
          const current = get().objectivesDone[playerId] ?? []
          const next = current.includes(objectiveId)
            ? current.filter((id) => id !== objectiveId)
            : [...current, objectiveId]
          set({ objectivesDone: { ...get().objectivesDone, [playerId]: next } })
        },

        sealVerdict: (ownerId, v) => {
          if (get().verdicts[ownerId]) return
          set({
            verdicts: {
              ...get().verdicts,
              [ownerId]: { playerOrTeamId: ownerId, ...v, submittedAt: Date.now() },
            },
          })
        },

        fillDemoVerdicts: () => {
          const { session, caseData, verdicts } = get()
          if (!session || !caseData) return
          const opts = caseData.solution.verdictOptions
          const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
          const next = { ...verdicts }
          for (const id of ownerIds(session)) {
            if (next[id]) continue
            next[id] = {
              playerOrTeamId: id,
              culpritId: pick(caseData.characters).id,
              methodId: pick(opts.methods).id,
              motiveId: pick(opts.motives).id,
              keyClueId: pick(opts.keyClueIds),
              submittedAt: Date.now(),
            }
          }
          set({ verdicts: next })
        },

        reset: () => set({ session: null, caseData: null, notebooks: {}, verdicts: {}, objectivesDone: {} }),
      }
    },
    {
      name: 'alibi-hardly-v1',
      partialize: (state: GameState) => ({
        session: state.session,
        notebooks: state.notebooks,
        verdicts: state.verdicts,
        objectivesDone: state.objectivesDone,
      }),
    },
  ),
)
