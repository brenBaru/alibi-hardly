import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { StateStorage } from 'zustand/middleware'
import type { FreeStage, MysteryCase } from '../core/caseTypes'
import { bestCast } from '../core/cast'
import { isFree, matchByRealName } from '../core/freeCase'
import { assignCharacters, assignTeams, makeId, makeRoomCode, ownerIds, ownerOf, shuffle } from '../core/gameLogic'
import { assembleGuestCase, privateKit, publicBundle, publicSkeleton } from '../core/antispoiler'
import type { PrivateKit } from '../core/antispoiler'
import { isCustomFile } from '../core/customCases'
import { cryptoAvailable, decryptWith, encryptFor, generateKeyPair } from '../core/kitCrypto'
import type { Envelope, KeyPairJwk } from '../core/kitCrypto'
import { ABSOLUTE_MAX_PLAYERS, playerCap, validateCase } from '../core/validateCase.js'
import type { Mark, Mode, Notebook, Player, Results, Session, Verdict, VerdictInput } from '../core/types'
import type { CasePart, GameTransport, TransportMessage } from './transport/GameTransport'

export const emptyNotebook = (): Notebook => ({ marks: {}, notes: [], liarStamps: [] })

const DEMO_NAMES = ['Maca', 'Tomi', 'Cande', 'Fede', 'Sofi', 'Lauti', 'Vero', 'Gonza', 'Pili', 'Mati', 'Nico']
const HELLO_EVERY_MS = 2000
const HELLO_TRIES = 5
const HEARTBEAT_MS = 10000
const CASE_CHUNK_CHARS = 30000
const CASE_RETRY_MS = 4000
const CASE_RESEND_GAP_MS = 3000
const ASK_MIN_GAP_MS = 1500
const CASE_CHUNK_GAP_MS = 120

export type Role = 'none' | 'host' | 'guest'
export type Connection = 'idle' | 'connecting' | 'online' | 'offline'
export type JoinResult = { ok: true } | { ok: false; error: string }

export interface Me {
  id: string
  nick: string
}

/** Datos que solo junta el anfitrión mientras se juega. */
export interface HostData {
  verdicts: Record<string, Verdict>
  stamps: Record<string, string[]>
  objectives: Record<string, string[]>
}
const emptyHostData = (): HostData => ({ verdicts: {}, stamps: {}, objectives: {} })

export interface StoreDeps {
  createTransport: () => GameTransport
  /** Dónde se guarda el estado. Si falta, no se guarda nada (útil para tests). */
  storage?: StateStorage
  persistName?: string
}

const memoryStorage = (): StateStorage => {
  const data = new Map<string, string>()
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

export interface GameState {
  me: Me | null
  role: Role
  session: Session | null
  caseData: MysteryCase | null
  notebooks: Record<string, Notebook>
  verdicts: Record<string, Verdict>
  objectivesDone: Record<string, string[]>
  hostData: HostData
  rev: number
  /** Invitado: lo que recibió del anfitrión. `caseData` se arma a partir de esto. */
  caseBase: MysteryCase | null
  caseFull: boolean
  kit: PrivateKit | null
  keyPair: KeyPairJwk | null

  debugViewerId: string | null
  presence: string[]
  connection: Connection
  clockOffset: number
  notice: string | null

  setCase: (c: MysteryCase) => void
  dismissNotice: () => void
  createSession: (args: {
    caseFile: string
    caseData: MysteryCase
    mode: Mode
    teamsEnabled: boolean
    hostNick: string
  }) => void
  joinRoom: (code: string, nick: string) => Promise<JoinResult>
  resume: () => Promise<void>
  addPlayer: (nick: string) => void
  addDemoPlayers: () => void
  removePlayer: (id: string) => void
  startGame: (choices: Record<string, string>) => void
  setViewer: (id: string | null) => void
  advance: () => void
  setStageMinutes: (index: number, minutes: number) => void
  releaseClue: (clueId: string) => void
  pauseTimer: () => void
  resumeTimer: () => void
  extendTimer: (ms: number) => void
  reassignCharacter: (playerId: string, characterId: string) => void
  setMark: (ownerId: string, characterId: string, mark: Mark) => void
  addNote: (ownerId: string, text: string, characterId?: string) => void
  removeNote: (ownerId: string, noteId: string) => void
  toggleLiarStamp: (ownerId: string, statementId: string) => void
  shareClue: (clueId: string) => void
  toggleObjective: (playerId: string, objectiveId: string) => void
  sealVerdict: (ownerId: string, v: VerdictInput) => void
  fillDemoVerdicts: () => void
  reset: () => void
}

export function createGameStore(deps: StoreDeps) {
  let transport: GameTransport | null = null
  let unsubs: (() => void)[] = []
  let helloTimer: ReturnType<typeof setInterval> | undefined
  let heartbeat: ReturnType<typeof setInterval> | undefined
  let lastRev = 0
  let pendingJoin: ((r: JoinResult) => void) | null = null
  let dataTimer: ReturnType<typeof setInterval> | undefined
  let dropTimer: ReturnType<typeof setInterval> | undefined
  let lastAsk = 0
  const lastSend: Record<CasePart, number> = { public: 0, full: 0 }
  const resendTimer: Record<CasePart, ReturnType<typeof setTimeout> | undefined> = { public: undefined, full: undefined }
  const pkByPlayer = new Map<string, JsonWebKey>()
  let chunkBuf: { part: CasePart; caseId: string; total: number; parts: Map<number, string> } | null = null
  let resuming = false

  const storage = deps.storage ?? memoryStorage()

  return create<GameState>()(
    persist(
      (set, get) => {
        const publish = (m: TransportMessage) => transport?.publish(m)

        // ---------- anfitrión: publicar la sesión ----------
        const publishSession = () => {
          const { session, role } = get()
          if (!session || role !== 'host') return
          const rev = Math.max(get().rev + 1, Date.now())
          set({ rev })
          const full = get().caseData
          publish({ type: 'session', session: full ? { ...session, pub: publicBundle(full, session) } : session, rev, sentAt: Date.now() })
        }
        const commit = (session: Session) => {
          set({ session })
          publishSession()
        }

        const clearTimers = () => {
          if (helloTimer !== undefined) clearInterval(helloTimer)
          if (heartbeat !== undefined) clearInterval(heartbeat)
          if (dataTimer !== undefined) clearInterval(dataTimer)
          if (dropTimer !== undefined) clearInterval(dropTimer)
          dropTimer = undefined
          dataTimer = undefined
          chunkBuf = null
          helloTimer = undefined
          heartbeat = undefined
        }

        const detach = (delayMs: number) => {
          clearTimers()
          unsubs.forEach((u) => u())
          unsubs = []
          const old = transport
          transport = null
          if (old) {
            if (delayMs > 0) setTimeout(() => old.disconnect(), delayMs)
            else old.disconnect()
          }
          set({ presence: [], connection: 'idle' })
        }

        const wipeLocal = () => {
          lastRev = 0
          set({
            role: 'none',
            session: null,
            caseData: null,
            notebooks: {},
            verdicts: {},
            objectivesDone: {},
            hostData: emptyHostData(),
            debugViewerId: null,
            rev: 0,
            clockOffset: 0,
            caseBase: null,
            caseFull: false,
            kit: null,
            keyPair: null,
          })
          pkByPlayer.clear()
        }

        const announce = () => {
          const { role, me } = get()
          if (role === 'host') publishSession()
          else if (role === 'guest' && me) publish({ type: 'hello', playerId: me.id, nick: me.nick, pk: get().keyPair?.publicJwk })
        }

        // ---------- anfitrión: aplicar un veredicto sellado ----------
        const applySeal = (ownerId: string, v: VerdictInput, stamps: string[], objectives: string[]) => {
          const session = get().session
          if (!session || session.sealedOwnerIds.includes(ownerId)) return
          if (!ownerIds(session).includes(ownerId)) return
          const hd = get().hostData
          set({
            hostData: {
              verdicts: {
                ...hd.verdicts,
                [ownerId]: {
                  playerOrTeamId: ownerId,
                  culpritId: v.culpritId,
                  methodId: v.methodId,
                  motiveId: v.motiveId,
                  keyClueId: v.keyClueId,
                  ...(v.answers ? { answers: v.answers } : {}),
                  submittedAt: Date.now(),
                },
              },
              stamps: { ...hd.stamps, [ownerId]: stamps },
              objectives: { ...hd.objectives, [ownerId]: objectives },
            },
          })
          commit({ ...session, sealedOwnerIds: [...session.sealedOwnerIds, ownerId] })
        }

        const addSharedClue = (session: Session, clueId: string) => {
          const caseData = get().caseData
          if (session.sharedClueIds.includes(clueId)) return
          if (caseData && !caseData.clues.some((c) => c.id === clueId)) return
          commit({ ...session, sharedClueIds: [...session.sharedClueIds, clueId] })
        }

        const uniqueNick = (session: Session, raw: string) => {
          const base = raw.trim().slice(0, 20) || 'Jugador'
          const used = new Set(session.players.map((p) => p.nick.toLowerCase()))
          if (!used.has(base.toLowerCase())) return base
          let n = 2
          while (used.has(`${base} ${n}`.toLowerCase())) n++
          return `${base} ${n}`
        }

        const sendSeal = (ownerId: string) => {
          const { me, verdicts, notebooks, objectivesDone } = get()
          const v = verdicts[ownerId]
          if (!me || !v) return
          publish({
            type: 'seal',
            playerId: me.id,
            ownerId,
            verdict: { culpritId: v.culpritId, methodId: v.methodId, motiveId: v.motiveId, keyClueId: v.keyClueId, ...(v.answers ? { answers: v.answers } : {}) },
            stamps: (notebooks[ownerId]?.liarStamps ?? []).map((s) => s.statementId),
            objectives: objectivesDone[ownerId] ?? [],
          })
        }

        // ---------- Partida libre: etapas y pistas con horario ----------
        const freeStages = (c: MysteryCase): FreeStage[] => c.free?.stages ?? []
        const stageMinutesOf = (session: Session, c: MysteryCase, index: number): number =>
          session.stageMinutes?.[index] ?? freeStages(c)[index]?.durationMin ?? 10
        /** Pasa a la etapa `index` (arranca su reloj) y destapa lo que sale en el minuto 0. */
        const startFreeStage = (session: Session, c: MysteryCase, index: number): Session => {
          const total = stageMinutesOf(session, c, index) * 60000
          return {
            ...session,
            phase: 'play',
            stageIndex: index,
            pausedLeftMs: undefined,
            stageTotalMs: total,
            roundEndsAt: Date.now() + total,
          }
        }
        /** Destapa `ids` y manda el dossier actualizado a quienes reciben pistas privadas. */
        const releaseIds = (ids: string[]) => {
          const { session, caseData, role } = get()
          if (role !== 'host' || !session || !caseData || ids.length === 0) return
          const already = new Set(session.releasedClueIds ?? [])
          const fresh = ids.filter((id) => !already.has(id) && caseData.clues.some((c) => c.id === id))
          if (fresh.length === 0) return
          const next: Session = { ...session, releasedClueIds: [...(session.releasedClueIds ?? []), ...fresh] }
          commit(next)
          const targets = new Set(fresh.flatMap((id) => caseData.clues.find((c) => c.id === id)?.unlock.privateTo ?? []))
          for (const p of next.players) if (p.characterId && targets.has(p.characterId)) void sendKit(p.id)
        }
        const dueDrops = (session: Session, c: MysteryCase): string[] => {
          if (session.phase !== 'play' || session.pausedLeftMs !== undefined || !session.roundEndsAt) return []
          const stage = freeStages(c)[session.stageIndex]
          if (!stage) return []
          const elapsed = (session.stageTotalMs ?? 0) - (session.roundEndsAt - Date.now())
          return stage.drops.filter((d) => d.atMin * 60000 <= elapsed).map((d) => d.clueId)
        }
        const tickDrops = () => {
          const { session, caseData, role } = get()
          if (role !== 'host' || !session || !caseData || !isFree(caseData)) return
          releaseIds(dueDrops(session, caseData))
        }

        // ---------- anti-spoiler: qué le llega a cada invitado ----------
        /** Anfitrión: manda el esqueleto público (o el caso completo en la revelación) en trozos. */
        const sendCase = (part: CasePart, force = false) => {
          const { caseData, role } = get()
          if (role !== 'host' || !caseData) return
          // Un solo envío sirve para todos (los trozos se difunden a la sala): no repetir en 3 s.
          const wait = CASE_RESEND_GAP_MS - (Date.now() - lastSend[part])
          if (!force && wait > 0) {
            // Pedido repetido: no lo atiendo ya, pero programo un envío para cuando pase el tiempo (así nadie se queda sin caso).
            if (!resendTimer[part]) {
              resendTimer[part] = setTimeout(() => {
                resendTimer[part] = undefined
                sendCase(part, true)
              }, wait)
            }
            return
          }
          lastSend[part] = Date.now()
          const text = JSON.stringify(part === 'full' ? caseData : publicSkeleton(caseData))
          const total = Math.max(1, Math.ceil(text.length / CASE_CHUNK_CHARS))
          for (let index = 0; index < total; index++) {
            // Un trozo cada tanto, para no pasarse del límite de mensajes por segundo del servidor.
            setTimeout(() => {
              if (!transport) return
              publish({ type: 'case-chunk', part, caseId: caseData.id, index, total, data: text.slice(index * CASE_CHUNK_CHARS, (index + 1) * CASE_CHUNK_CHARS) })
            }, index * CASE_CHUNK_GAP_MS)
          }
        }

        /** Anfitrión: manda a un jugador su dossier privado, cifrado con la clave pública que él mandó. */
        const sendKit = async (playerId: string) => {
          const { session, caseData, role } = get()
          if (role !== 'host' || !session || !caseData || session.mode !== 'A') return
          const player = session.players.find((p) => p.id === playerId)
          if (!player || player.isHost || !player.characterId) return
          const kit = privateKit(caseData, player.characterId, session)
          if (!kit) return
          const text = JSON.stringify(kit)
          const pk = pkByPlayer.get(playerId)
          try {
            if (pk && cryptoAvailable()) {
              const env = await encryptFor(pk, text)
              publish({ type: 'kit', playerId, enc: true, payload: JSON.stringify(env) })
            } else if (!pk) {
              return // todavía no mandó su clave: lo reintenta cuando vuelva a presentarse
            } else {
              publish({ type: 'kit', playerId, enc: false, payload: text })
            }
          } catch {
            /* el invitado lo vuelve a pedir */
          }
        }

        const sendAllKits = () => {
          const session = get().session
          if (!session) return
          for (const p of session.players) if (!p.isHost) void sendKit(p.id)
        }

        /** Invitado: rearma el caso que se muestra a partir de lo recibido. */
        const recompute = () => {
          const { caseBase, kit, caseFull, session, role } = get()
          if (role !== 'guest' || !caseBase || !session) return
          set({ caseData: assembleGuestCase(caseBase, kit, session, caseFull) })
        }

        /** Invitado: pide lo que le falta (esqueleto, dossier, caso completo) hasta que llegue. */
        const missing = () => {
          const { role, caseBase, caseFull, kit, session, me } = get()
          if (role !== 'guest' || !session || !me) return []
          const out: string[] = []
          if (!caseBase) out.push('public')
          if (session.phase === 'reveal' && !caseFull) out.push('full')
          const mine = session.players.find((p) => p.id === me.id)
          if (session.mode === 'A' && mine?.characterId && (!kit || kit.character.id !== mine.characterId) && session.phase !== 'lobby') out.push('kit')
          return out
        }
        const ensureData = () => {
          const ask = () => {
            const { me } = get()
            // Tope de frecuencia: si no, pedir dispara una respuesta que dispara otro pedido.
            if (Date.now() - lastAsk < ASK_MIN_GAP_MS) return
            const need = missing()
            if (need.length === 0 || !me) {
              if (dataTimer !== undefined) clearInterval(dataTimer)
              dataTimer = undefined
              return
            }
            lastAsk = Date.now()
            if (need.includes('public')) publish({ type: 'case-request', playerId: me.id, part: 'public' })
            if (need.includes('full')) publish({ type: 'case-request', playerId: me.id, part: 'full' })
            if (need.includes('kit')) announce() // el hello lleva la clave; el anfitrión responde con el kit
          }
          if (missing().length === 0) return
          if (dataTimer === undefined) dataTimer = setInterval(ask, CASE_RETRY_MS)
          ask()
        }

        const receiveChunk = (m: Extract<TransportMessage, { type: 'case-chunk' }>) => {
          const { session, role } = get()
          if (role !== 'guest' || !session) return
          if (m.part === 'public' && get().caseBase) return
          if (m.part === 'full' && get().caseFull) return
          if (!chunkBuf || chunkBuf.part !== m.part || chunkBuf.caseId !== m.caseId || chunkBuf.total !== m.total) {
            chunkBuf = { part: m.part, caseId: m.caseId, total: m.total, parts: new Map() }
          }
          chunkBuf.parts.set(m.index, m.data)
          if (chunkBuf.parts.size < chunkBuf.total) return
          let text = ''
          for (let i = 0; i < chunkBuf.total; i++) text += chunkBuf.parts.get(i) ?? ''
          const part = chunkBuf.part
          chunkBuf = null
          try {
            const parsed: unknown = JSON.parse(text)
            // El esqueleto tiene la solución vacía a propósito: solo se valida el caso completo.
            if (part === 'full' && validateCase(parsed).errors.length > 0) throw new Error('invalid')
            set({ caseBase: parsed as MysteryCase, caseFull: part === 'full' })
            recompute()
          } catch {
            set({ notice: 'No se pudo recibir el caso del anfitrión. Reintentando…' })
          }
        }

        const receiveKit = async (m: Extract<TransportMessage, { type: 'kit' }>) => {
          const { me, keyPair } = get()
          if (!me || m.playerId !== me.id) return
          try {
            const text = m.enc ? await decryptWith((keyPair as KeyPairJwk).privateJwk, JSON.parse(m.payload) as Envelope) : m.payload
            set({ kit: JSON.parse(text) as PrivateKit })
            recompute()
          } catch {
            /* se vuelve a pedir solo */
          }
        }

        const buildResults = (): Results => {
          const { session, hostData, verdicts, notebooks, objectivesDone } = get()
          const out: Results = { verdicts: {}, stamps: {}, objectives: {} }
          if (!session) return out
          for (const id of ownerIds(session)) {
            const v = hostData.verdicts[id] ?? verdicts[id]
            if (v) out.verdicts[id] = v
            out.stamps[id] = hostData.stamps[id] ?? (notebooks[id]?.liarStamps ?? []).map((s) => s.statementId)
            out.objectives[id] = hostData.objectives[id] ?? objectivesDone[id] ?? []
          }
          return out
        }

        // ---------- recepción de mensajes ----------
        const onMessage = (m: TransportMessage) => {
          const { role, me, session } = get()
          if (!me) return

          if (role === 'host' && session) {
            switch (m.type) {
              case 'hello': {
                if (m.playerId === me.id) return
                if (m.pk) pkByPlayer.set(m.playerId, m.pk)
                if (session.players.some((p) => p.id === m.playerId)) {
                  publishSession()
                  if (session.phase !== 'lobby') void sendKit(m.playerId)
                  return
                }
                if (session.phase !== 'lobby') {
                  publish({ type: 'denied', playerId: m.playerId, reason: 'started' })
                  return
                }
                const cd = get().caseData
                const max = cd ? playerCap(cd, session.mode) : ABSOLUTE_MAX_PLAYERS
                if (session.players.length >= max) {
                  publish({ type: 'denied', playerId: m.playerId, reason: 'full' })
                  return
                }
                const player: Player = { id: m.playerId, nick: uniqueNick(session, m.nick), isHost: false }
                commit({ ...session, players: [...session.players, player] })
                return
              }
              case 'sync-request':
                publishSession()
                return
              case 'case-request':
                if (m.part === 'public' || session.phase === 'reveal') sendCase(m.part)
                return
              case 'leave':
                if (session.phase === 'lobby') {
                  commit({ ...session, players: session.players.filter((p) => p.id !== m.playerId || p.isHost) })
                }
                return
              case 'share-clue': {
                const sender = session.players.find((p) => p.id === m.playerId)
                const clue = get().caseData?.clues.find((c) => c.id === m.clueId)
                if (!sender || session.mode !== 'A') return
                const priv = clue?.unlock.privateTo ?? []
                if (!clue || !sender.characterId || !priv.includes(sender.characterId)) return
                addSharedClue(session, m.clueId)
                return
              }
              case 'seal': {
                const sender = session.players.find((p) => p.id === m.playerId)
                if (!sender || session.phase !== 'verdict') return
                if (ownerOf(session, sender) !== m.ownerId) return
                applySeal(m.ownerId, m.verdict, m.stamps, m.objectives)
                return
              }
              default:
                return
            }
          }

          if (role === 'guest') {
            if (m.type === 'session') {
              if (session && m.session.roomCode !== session.roomCode) return
              if (m.rev <= lastRev) return
              if (!m.session.players.some((p) => p.id === me.id)) {
                if (session) {
                  detach(0)
                  wipeLocal()
                  set({ notice: 'El anfitrión te sacó de la sala.' })
                }
                return
              }
              lastRev = m.rev
              const same = !!session && JSON.stringify(session) === JSON.stringify(m.session)
              set({ clockOffset: m.sentAt - Date.now(), ...(same ? {} : { session: m.session }) })
              if (helloTimer !== undefined) {
                clearInterval(helloTimer)
                helloTimer = undefined
              }
              if (pendingJoin) {
                pendingJoin({ ok: true })
                pendingJoin = null
              }
              for (const id of Object.keys(get().verdicts)) {
                if (!m.session.sealedOwnerIds.includes(id)) sendSeal(id)
              }
              recompute()
              ensureData()
              return
            }
            if (m.type === 'case-chunk') {
              receiveChunk(m)
              return
            }
            if (m.type === 'kit') {
              void receiveKit(m)
              return
            }
            if (m.type === 'denied' && m.playerId === me.id && !session) {
              const error = m.reason === 'started' ? 'La partida ya empezó.' : 'La sala está llena.'
              detach(0)
              wipeLocal()
              if (pendingJoin) {
                pendingJoin({ ok: false, error })
                pendingJoin = null
              }
              return
            }
            if (m.type === 'closed' && session) {
              detach(0)
              wipeLocal()
              set({ notice: 'El anfitrión cerró la sala.' })
            }
          }
        }

        // ---------- conexión ----------
        const attach = async (roomCode: string): Promise<boolean> => {
          const me = get().me
          if (!me) return false
          detach(0)
          const t = deps.createTransport()
          transport = t
          unsubs = [
            t.subscribe(onMessage),
            t.onPresence((ids) => set({ presence: ids })),
            t.onStatus((s) => {
              set({ connection: s })
              if (s === 'online') announce()
            }),
          ]
          set({ connection: 'connecting' })
          try {
            await t.connect(roomCode, me.id)
          } catch (e) {
            if (transport === t) set({ connection: 'offline', notice: e instanceof Error ? e.message : String(e) })
            return false
          }
          if (transport !== t) return false
          set({ connection: 'online' })
          announce()
          if (get().role === 'host') {
            heartbeat = setInterval(publishSession, HEARTBEAT_MS)
            dropTimer = setInterval(tickDrops, 1000)
          }
          return true
        }

        return {
          me: null,
          role: 'none',
          session: null,
          caseData: null,
          notebooks: {},
          verdicts: {},
          objectivesDone: {},
          hostData: emptyHostData(),
          rev: 0,
          caseBase: null,
          caseFull: false,
          kit: null,
          keyPair: null,
          debugViewerId: null,
          presence: [],
          connection: 'idle',
          clockOffset: 0,
          notice: null,

          setCase: (c) => set({ caseData: c }),
          dismissNotice: () => set({ notice: null }),

          createSession: ({ caseFile, caseData, mode, teamsEnabled, hostNick }) => {
            const prev = get().me
            const me: Me = { id: prev?.id ?? makeId('p'), nick: hostNick.trim().slice(0, 20) || 'Anfitrión' }
            const roomCode = makeRoomCode()
            lastRev = 0
            set({
              me,
              role: 'host',
              caseData,
              notebooks: {},
              verdicts: {},
              objectivesDone: {},
              hostData: emptyHostData(),
              debugViewerId: null,
              rev: 0,
              notice: null,
              session: {
                roomCode,
                caseId: caseData.id,
                caseFile,
                mode,
                teamsEnabled: mode === 'B' && teamsEnabled,
                phase: 'lobby',
                stageIndex: 0,
                players: [{ id: me.id, nick: me.nick, isHost: true }],
                sharedClueIds: [],
                sealedOwnerIds: [],
              },
            })
            void attach(roomCode)
          },

          joinRoom: async (code, nick) => {
            const clean = code.trim().toUpperCase()
            const name = nick.trim().slice(0, 20)
            if (clean.length !== 4) return { ok: false, error: 'El código tiene 4 letras o números.' }
            if (!name) return { ok: false, error: 'Escribí tu nombre para entrar.' }
            const prev = get().me
            lastRev = 0
            const keyPair = await generateKeyPair().catch(() => null)
            set({
              me: { id: prev?.id ?? makeId('p'), nick: name },
              role: 'guest',
              session: null,
              caseData: null,
              caseBase: null,
              caseFull: false,
              kit: null,
              keyPair,
              notebooks: {},
              verdicts: {},
              objectivesDone: {},
              hostData: emptyHostData(),
              notice: null,
            })
            // La promesa se crea antes de conectar: la respuesta del anfitrión puede llegar apenas se abre el canal.
            const outcome = new Promise<JoinResult>((resolve) => {
              pendingJoin = resolve
            })
            const finish = (r: JoinResult) => {
              const resolve = pendingJoin
              pendingJoin = null
              resolve?.(r)
            }
            const connected = await attach(clean)
            if (!pendingJoin) return outcome
            if (!connected) {
              const error = get().notice ?? 'No se pudo conectar.'
              detach(0)
              wipeLocal()
              set({ notice: null })
              finish({ ok: false, error })
              return outcome
            }
            let tries = 0
            helloTimer = setInterval(() => {
              tries++
              if (tries > HELLO_TRIES) {
                detach(0)
                wipeLocal()
                finish({ ok: false, error: 'No encontramos esa sala. Revisá el código y que el anfitrión la haya creado.' })
                return
              }
              announce()
            }, HELLO_EVERY_MS)
            return outcome
          },

          resume: async () => {
            if (resuming) return
            const { role, session, me } = get()
            if (role === 'none' || !me) return
            if (!session) {
              wipeLocal()
              return
            }
            resuming = true
            lastRev = 0
            try {
              recompute()
              await attach(session.roomCode)
              ensureData()
            } finally {
              resuming = false
            }
          },

          addPlayer: (nick) => {
            const { session, caseData, role } = get()
            const clean = nick.trim()
            if (role !== 'host' || !session || !caseData || !clean) return
            if (session.players.length >= playerCap(caseData, session.mode)) return
            const player: Player = { id: makeId('p'), nick: uniqueNick(session, clean), isHost: false }
            commit({ ...session, players: [...session.players, player] })
          },

          addDemoPlayers: () => {
            const { session, caseData, role } = get()
            if (role !== 'host' || !session || !caseData) return
            const target = Math.min(caseData.meta.players.min, playerCap(caseData, session.mode))
            const used = new Set(session.players.map((p) => p.nick))
            const names = shuffle(DEMO_NAMES).filter((n) => !used.has(n))
            const added: Player[] = []
            let count = session.players.length
            while (count < target && names.length > 0) {
              added.push({ id: makeId('p'), nick: names.pop() as string, isHost: false })
              count++
            }
            commit({ ...session, players: [...session.players, ...added] })
          },

          removePlayer: (id) => {
            const { session, role } = get()
            if (role !== 'host' || !session || session.phase !== 'lobby') return
            commit({ ...session, players: session.players.filter((p) => p.id !== id || p.isHost) })
          },

          startGame: (choices) => {
            const { session, caseData, role } = get()
            if (role !== 'host' || !session || !caseData || session.phase !== 'lobby') return
            let players = session.players
            if (isFree(caseData)) {
              const wanted = { ...matchByRealName(players, caseData.characters), ...choices }
              // Con menos jugadores que personajes se juegan los que dejan completos a los aliados y a quienes tienen las respuestas.
              const cast = bestCast(caseData, players.length, Object.values(wanted))
              const map = assignCharacters(players, caseData.characters.filter((c) => cast.includes(c.id)), '', wanted)
              players = players.map((p) => ({ ...p, characterId: map[p.id] }))
              const started = startFreeStage({ ...session, players, releasedClueIds: [] }, caseData, 0)
              commit(started)
              sendAllKits()
              releaseIds(dueDrops(started, caseData))
              return
            }
            if (session.mode === 'A') {
              const map = assignCharacters(players, caseData.characters, caseData.solution.culpritId, choices)
              players = players.map((p) => ({ ...p, characterId: map[p.id] }))
            } else if (session.teamsEnabled) {
              const teams = assignTeams(players)
              players = players.map((p) => ({ ...p, teamId: teams[p.id] }))
            }
            const first = caseData.rounds.find((r) => r.number === 1)
            commit({
              ...session,
              players,
              stageIndex: 0,
              phase: session.mode === 'A' ? 'r1_alibis' : 'investigation',
              roundEndsAt: session.mode === 'A' && first ? Date.now() + first.durationMin * 60000 : undefined,
            })
            sendAllKits()
          },

          setViewer: (id) => set({ debugViewerId: id }),

          advance: () => {
            const { session: current, caseData, role } = get()
            if (role !== 'host' || !current || !caseData) return
            const session: Session = { ...current, pausedLeftMs: undefined }
            const timer = (n: number) => {
              const r = caseData.rounds.find((x) => x.number === n)
              return r ? Date.now() + r.durationMin * 60000 : undefined
            }
            if (isFree(caseData) && session.phase === 'play') {
              const last = freeStages(caseData).length - 1
              if (session.stageIndex < last) {
                const next = startFreeStage(session, caseData, session.stageIndex + 1)
                commit(next)
                releaseIds(dueDrops(next, caseData))
              } else {
                commit({ ...session, phase: 'verdict', roundEndsAt: undefined, stageTotalMs: undefined })
              }
              return
            }
            switch (session.phase) {
              case 'r1_alibis':
                commit({ ...session, phase: 'r2_evidence', roundEndsAt: timer(2) })
                break
              case 'r2_evidence':
                commit({ ...session, phase: 'r3_accusation', roundEndsAt: timer(3) })
                break
              case 'r3_accusation':
                commit({ ...session, phase: 'verdict', roundEndsAt: undefined })
                break
              case 'investigation':
                if (session.stageIndex < caseData.board.stages.length - 1) {
                  commit({ ...session, stageIndex: session.stageIndex + 1 })
                } else {
                  commit({ ...session, phase: 'verdict' })
                }
                break
              case 'verdict':
                commit({ ...session, phase: 'reveal', results: buildResults() })
                sendCase('full', true)
                break
              default:
                break
            }
          },

          setStageMinutes: (index, minutes) => {
            const { session, caseData, role } = get()
            if (role !== 'host' || !session || !caseData || !isFree(caseData)) return
            const stages = freeStages(caseData)
            if (index < 0 || index >= stages.length) return
            const mins = Math.max(1, Math.min(240, Math.round(minutes)))
            const list = stages.map((st, i) => session.stageMinutes?.[i] ?? st.durationMin)
            const old = list[index]
            list[index] = mins
            let next: Session = { ...session, stageMinutes: list }
            if (session.phase === 'play' && session.stageIndex === index) {
              const delta = (mins - old) * 60000
              next = { ...next, stageTotalMs: Math.max(60000, (session.stageTotalMs ?? 0) + delta) }
              if (session.pausedLeftMs !== undefined) next.pausedLeftMs = Math.max(0, session.pausedLeftMs + delta)
              else if (session.roundEndsAt) next.roundEndsAt = Math.max(Date.now() + 1000, session.roundEndsAt + delta)
            }
            commit(next)
          },

          releaseClue: (clueId) => releaseIds([clueId]),

          pauseTimer: () => {
            const { session, role } = get()
            if (role !== 'host' || !session?.roundEndsAt || session.pausedLeftMs !== undefined) return
            commit({ ...session, pausedLeftMs: Math.max(0, session.roundEndsAt - Date.now()) })
          },

          resumeTimer: () => {
            const { session, role } = get()
            if (role !== 'host' || !session || session.pausedLeftMs === undefined) return
            commit({ ...session, roundEndsAt: Date.now() + session.pausedLeftMs, pausedLeftMs: undefined })
          },

          extendTimer: (ms) => {
            const { session, role } = get()
            if (role !== 'host' || !session?.roundEndsAt) return
            const total = session.stageTotalMs === undefined ? {} : { stageTotalMs: session.stageTotalMs + ms }
            if (session.pausedLeftMs !== undefined) {
              commit({ ...session, ...total, pausedLeftMs: session.pausedLeftMs + ms })
            } else {
              commit({ ...session, ...total, roundEndsAt: Math.max(session.roundEndsAt, Date.now()) + ms })
            }
          },

          /** Cambia el personaje de un jugador. Si otro lo tenía, intercambian. Solo antes del veredicto y si nadie selló. */
          reassignCharacter: (playerId, characterId) => {
            const { session, caseData, role, objectivesDone, hostData } = get()
            if (role !== 'host' || !session || !caseData || session.mode !== 'A') return
            if (session.phase === 'lobby' || session.phase === 'verdict' || session.phase === 'reveal') return
            if (!caseData.characters.some((c) => c.id === characterId)) return
            const target = session.players.find((p) => p.id === playerId)
            if (!target || target.characterId === characterId) return
            if (session.sealedOwnerIds.includes(playerId)) return
            const other = session.players.find((p) => p.id !== playerId && p.characterId === characterId)
            if (other && session.sealedOwnerIds.includes(other.id)) return
            const previous = target.characterId
            const touched = [playerId, ...(other ? [other.id] : [])]
            const players = session.players.map((p) => {
              if (p.id === playerId) return { ...p, characterId }
              if (other && p.id === other.id) return { ...p, characterId: previous }
              return p
            })
            // Los objetivos hechos pertenecen al personaje anterior: se reinician.
            const nextObjectives = { ...objectivesDone }
            const nextHostObjectives = { ...hostData.objectives }
            for (const id of touched) {
              delete nextObjectives[id]
              delete nextHostObjectives[id]
            }
            set({ objectivesDone: nextObjectives, hostData: { ...hostData, objectives: nextHostObjectives } })
            commit({ ...session, players })
            for (const id of touched) void sendKit(id)
          },

          setMark: (ownerId, characterId, mark) =>
            patchNotebook(set, get, ownerId, (nb) => ({ ...nb, marks: { ...nb.marks, [characterId]: mark } })),

          addNote: (ownerId, text, characterId) => {
            const clean = text.trim()
            if (!clean) return
            patchNotebook(set, get, ownerId, (nb) => ({
              ...nb,
              notes: [{ id: makeId('n'), characterId, text: clean, ts: Date.now() }, ...nb.notes],
            }))
          },

          removeNote: (ownerId, noteId) =>
            patchNotebook(set, get, ownerId, (nb) => ({ ...nb, notes: nb.notes.filter((n) => n.id !== noteId) })),

          toggleLiarStamp: (ownerId, statementId) =>
            patchNotebook(set, get, ownerId, (nb) => {
              const has = nb.liarStamps.some((s) => s.statementId === statementId)
              return {
                ...nb,
                liarStamps: has
                  ? nb.liarStamps.filter((s) => s.statementId !== statementId)
                  : [...nb.liarStamps, { statementId, ts: Date.now() }],
              }
            }),

          shareClue: (clueId) => {
            const { session, role, me, debugViewerId } = get()
            if (!session || !me || session.sharedClueIds.includes(clueId)) return
            if (role === 'host') addSharedClue(session, clueId)
            else publish({ type: 'share-clue', playerId: debugViewerId ?? me.id, clueId })
          },

          toggleObjective: (playerId, objectiveId) => {
            const current = get().objectivesDone[playerId] ?? []
            const next = current.includes(objectiveId) ? current.filter((id) => id !== objectiveId) : [...current, objectiveId]
            set({ objectivesDone: { ...get().objectivesDone, [playerId]: next } })
          },

          sealVerdict: (ownerId, v) => {
            const { verdicts, role, notebooks, objectivesDone, session } = get()
            if (!session || verdicts[ownerId]) return
            set({
              verdicts: { ...verdicts, [ownerId]: { playerOrTeamId: ownerId, ...v, submittedAt: Date.now() } },
            })
            if (role === 'host') {
              applySeal(ownerId, v, (notebooks[ownerId]?.liarStamps ?? []).map((s) => s.statementId), objectivesDone[ownerId] ?? [])
            } else {
              sendSeal(ownerId)
            }
          },

          fillDemoVerdicts: () => {
            const { session, caseData, role } = get()
            if (role !== 'host' || !session || !caseData) return
            if (isFree(caseData)) {
              const free = caseData.free!
              const pickOne = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
              for (const id of ownerIds(session)) {
                if (get().session?.sealedOwnerIds.includes(id)) continue
                const answers: Record<string, string[]> = {}
                for (const q of free.ballot) {
                  if (q.type === 'choice') answers[q.id] = [pickOne(q.options ?? [{ id: '', label: '' }]).id]
                  else answers[q.id] = shuffle(caseData.characters).slice(0, q.type === 'character' ? 1 : q.count ?? 2).map((c) => c.id)
                }
                applySeal(id, { culpritId: '', methodId: '', motiveId: '', keyClueId: '', answers }, [], [])
              }
              return
            }
            const opts = caseData.solution.verdictOptions
            const pick = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
            for (const id of ownerIds(session)) {
              if (get().session?.sealedOwnerIds.includes(id)) continue
              applySeal(
                id,
                {
                  culpritId: pick(caseData.characters).id,
                  methodId: pick(opts.methods).id,
                  motiveId: pick(opts.motives).id,
                  keyClueId: pick(opts.keyClueIds),
                },
                [],
                [],
              )
            }
          },

          reset: () => {
            const { role, session, me } = get()
            if (role === 'host') publish({ type: 'closed' })
            else if (role === 'guest' && session && me) publish({ type: 'leave', playerId: me.id })
            pendingJoin = null
            detach(300)
            wipeLocal()
          },
        }
      },
      {
        name: deps.persistName ?? 'alibi-hardly-v2',
        storage: createJSONStorage(() => storage),
        partialize: (state: GameState) => ({
          caseData: state.role === 'host' && state.session && isCustomFile(state.session.caseFile) ? state.caseData : null,
          caseBase: state.caseBase,
          caseFull: state.caseFull,
          kit: state.kit,
          keyPair: state.keyPair,
          me: state.me,
          role: state.role,
          session: state.session,
          notebooks: state.notebooks,
          verdicts: state.verdicts,
          objectivesDone: state.objectivesDone,
          hostData: state.hostData,
          rev: state.rev,
        }),
      },
    ),
  )
}

function patchNotebook(
  set: (partial: Partial<GameState>) => void,
  get: () => GameState,
  ownerId: string,
  fn: (nb: Notebook) => Notebook,
) {
  const current = get().notebooks[ownerId] ?? emptyNotebook()
  set({ notebooks: { ...get().notebooks, [ownerId]: fn(current) } })
}
