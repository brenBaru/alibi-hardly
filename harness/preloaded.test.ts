import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGameStore } from '../src/state/gameStore'
import type { GameTransport, TransportMessage, TransportStatus } from '../src/state/transport/GameTransport'
import { normalizeFree } from '../src/core/freeCase'
import { scoreFree } from '../src/core/scoringFree'
import { validateCase } from '../src/core/validateCase.js'

const manifest = JSON.parse(readFileSync('/home/claude/proj/public/cases/index.json', 'utf8')) as { id: string; file: string; rol?: boolean; players: string; durationMin: number }[]
const ok = (m: string) => console.log('✅ ' + m)
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms))
const until = async (cond: () => boolean, ms = 8000) => { for (let i = 0; i < ms / 25 && !cond(); i++) await tick(25); assert.ok(cond(), 'timeout esperando condición') }
class Hub { rooms = new Map<string, Set<MemT>>() }
class MemT implements GameTransport {
  handlers = new Set<(m: TransportMessage) => void>(); presence = new Set<(i: string[]) => void>(); status = new Set<(s: TransportStatus) => void>()
  room = ''
  constructor(private hub: Hub) {}
  async connect(room: string) { this.room = room; if (!this.hub.rooms.has(room)) this.hub.rooms.set(room, new Set()); this.hub.rooms.get(room)!.add(this); this.status.forEach((h) => h('online')) }
  publish(m: TransportMessage) { const j = JSON.stringify(m); for (const t of this.hub.rooms.get(this.room) ?? []) if (t !== this) queueMicrotask(() => t.handlers.forEach((h) => h(JSON.parse(j)))) }
  subscribe(h: (m: TransportMessage) => void) { this.handlers.add(h); return () => void this.handlers.delete(h) }
  onPresence(h: (i: string[]) => void) { this.presence.add(h); return () => void this.presence.delete(h) }
  onStatus(h: (s: TransportStatus) => void) { this.status.add(h); return () => void this.status.delete(h) }
  disconnect() { this.hub.rooms.get(this.room)?.delete(this) }
}
const mem = () => { const d = new Map<string, string>(); return { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => void d.set(k, v), removeItem: (k: string) => void d.delete(k) } }

async function play(file: string) {
  const raw = JSON.parse(readFileSync('/home/claude/proj/public/cases/' + file, 'utf8'))
  const v = validateCase(raw)
  assert.deepEqual(v.errors, [], file + ': ' + v.errors.join(' | '))
  assert.deepEqual(v.warnings, [], file + ': ' + v.warnings.join(' | '))
  const full = normalizeFree(raw)
  const n = full.characters.length
  const hub = new Hub()
  const mk = () => createGameStore({ createTransport: () => new MemT(hub), storage: mem(), persistName: 'k' })
  const H = mk()
  const guests = Array.from({ length: n - 1 }, mk)
  H.getState().createSession({ caseFile: file, caseData: full, mode: 'A', teamsEnabled: false, hostNick: 'Host' })
  await tick()
  const code = H.getState().session!.roomCode
  for (const [i, g] of guests.entries()) assert.deepEqual(await g.getState().joinRoom(code, 'J' + i), { ok: true })
  const S = () => H.getState().session!
  H.getState().startGame({})
  await until(() => guests.every((g) => g.getState().kit))
  const charOf = (id: string) => S().players.find((p) => p.id === id)!.characterId!
  // cada personaje lo tiene exactamente un jugador
  assert.equal(new Set(S().players.map((p) => p.characterId)).size, n)
  // los grupos: mismo texto para todos los integrantes; nadie más lo ve
  for (const g of full.free!.groups) {
    guests.forEach((gu) => {
      const me = gu.getState().me!.id
      const cid = charOf(me)
      const kitGroups = gu.getState().kit!.groups ?? []
      const has = kitGroups.some((k) => k.text === g.text)
      assert.equal(has, g.memberIds.includes(cid), `${file}: grupo ${g.id} visible solo para sus integrantes`)
    })
  }
  // todas las pistas de la partida se destapan avanzando etapas y soltando a mano
  const stages = full.free!.stages
  for (let k = 0; k < stages.length; k++) {
    for (const d of stages[k]!.drops) H.getState().releaseClue(d.clueId)
    H.getState().advance()
  }
  assert.equal(S().phase, 'verdict')
  assert.equal((S().releasedClueIds ?? []).length, full.clues.length, file + ': todas las pistas se destapan')
  // el primer invitado sella con todas las respuestas correctas
  const g0 = guests[0]!
  const ans = { culpritId: '', methodId: '', motiveId: '', keyClueId: '', answers: full.free!.answers }
  g0.getState().sealVerdict(g0.getState().me!.id, ans)
  await until(() => S().sealedOwnerIds.length === 1)
  H.getState().advance()
  assert.equal(S().phase, 'reveal')
  const sc = scoreFree(full, S(), S().results, g0.getState().me!.id)
  const max = full.free!.ballot.reduce((a, q) => a + q.points, 0)
  assert.equal(sc.lines.filter((l) => !l.label.startsWith('Objetivo:')).reduce((a, l) => a + l.points, 0), max, file + ': con todo correcto se suman todos los puntos de la papeleta')
  ok(`${file}: ${n} jugadores, grupos privados, ${full.clues.length} pistas y puntaje máximo ${max}`)
}

async function fewer(file: string, n: number) {
  const raw = JSON.parse(readFileSync('/home/claude/proj/public/cases/' + file, 'utf8'))
  const full = normalizeFree(raw)
  const hub = new Hub()
  const mk = () => createGameStore({ createTransport: () => new MemT(hub), storage: mem(), persistName: 'k' })
  const H = mk()
  const guests = Array.from({ length: n - 1 }, mk)
  H.getState().createSession({ caseFile: file, caseData: full, mode: 'A', teamsEnabled: false, hostNick: 'Host' })
  await tick()
  const code = H.getState().session!.roomCode
  for (const [i, g] of guests.entries()) await g.getState().joinRoom(code, 'J' + i)
  H.getState().startGame({})
  const played = new Set(H.getState().session!.players.map((p) => p.characterId))
  assert.equal(played.size, n)
  for (const g of full.free!.groups) {
    const k = g.memberIds.filter((m) => played.has(m)).length
    assert.ok(k === 0 || k === g.memberIds.length, `${file}: con ${n} jugadores el grupo ${g.id} quedó partido`)
  }
  for (const q of full.free!.ballot) if (q.type === 'character') assert.ok(played.has(full.free!.answers[q.id]![0]!), `${file}: con ${n} jugadores no juega la respuesta de ${q.id}`)
  ok(`${file}: con ${n} jugadores de ${full.characters.length} el reparto deja grupos completos y a quien tiene la respuesta`)
}

async function main() {
  const rol = manifest.filter((m) => m.rol)
  assert.ok(rol.length >= 4, 'hay al menos 4 juegos de rol precargados')
  for (const m of rol) await play(m.file)
  await fewer('caso-rol-egresados.json', 8)
  await fewer('caso-rol-casino.json', 6)
  await fewer('caso-rol-alvear.json', 7)
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
