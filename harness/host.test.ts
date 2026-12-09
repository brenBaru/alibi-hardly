import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGameStore } from '../src/state/gameStore'
import type { GameTransport, TransportMessage, TransportStatus } from '../src/state/transport/GameTransport'
import type { MysteryCase } from '../src/core/caseTypes'

const full = JSON.parse(readFileSync('/mnt/user-data/outputs/caso-001.json', 'utf8')) as MysteryCase
const ok = (m: string) => console.log('✅ ' + m)
const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms))
const until = async (cond: () => boolean, ms = 6000) => { for (let i = 0; i < ms / 25 && !cond(); i++) await tick(25); assert.ok(cond(), 'timeout esperando condición') }

class Hub { rooms = new Map<string, Set<MemT>>() }
class MemT implements GameTransport {
  handlers = new Set<(m: TransportMessage) => void>(); presence = new Set<(i: string[]) => void>(); status = new Set<(s: TransportStatus) => void>()
  room = ''; id = ''
  constructor(private hub: Hub) {}
  async connect(room: string, id: string) { this.room = room; this.id = id; if (!this.hub.rooms.has(room)) this.hub.rooms.set(room, new Set()); this.hub.rooms.get(room)!.add(this); this.status.forEach((h) => h('online')) }
  publish(m: TransportMessage) {
    const json = JSON.stringify(m)
    for (const t of this.hub.rooms.get(this.room) ?? []) if (t !== this) queueMicrotask(() => t.handlers.forEach((h) => h(JSON.parse(json))))
  }
  subscribe(h: (m: TransportMessage) => void) { this.handlers.add(h); return () => void this.handlers.delete(h) }
  onPresence(h: (i: string[]) => void) { this.presence.add(h); return () => void this.presence.delete(h) }
  onStatus(h: (s: TransportStatus) => void) { this.status.add(h); return () => void this.status.delete(h) }
  disconnect() { this.hub.rooms.get(this.room)?.delete(this) }
}
const mem = () => { const d = new Map<string, string>(); return { getItem: (k: string) => d.get(k) ?? null, setItem: (k: string, v: string) => void d.set(k, v), removeItem: (k: string) => void d.delete(k) } }

async function main() {
  const hub = new Hub()
  const hostStorage = mem()
  const mk = (storage = mem()) => createGameStore({ createTransport: () => new MemT(hub), storage, persistName: 'k' })
  let H = mk(hostStorage)
  const guests = [mk(), mk(), mk()]
  H.getState().createSession({ caseFile: 'caso-001.json', caseData: full, mode: 'A', teamsEnabled: false, hostNick: 'Host' })
  await tick()
  const code = H.getState().session!.roomCode
  for (const [i, g] of guests.entries()) assert.deepEqual(await g.getState().joinRoom(code, 'G' + i), { ok: true })
  H.getState().startGame({})
  await until(() => guests.every((g) => g.getState().kit))

  // ---- reloj ----
  const s0 = H.getState().session!
  assert.ok(s0.roundEndsAt)
  guests[0].getState().pauseTimer()
  await tick()
  assert.equal(H.getState().session!.pausedLeftMs, undefined, 'un invitado no puede pausar')
  H.getState().pauseTimer()
  await until(() => guests[0].getState().session!.pausedLeftMs !== undefined)
  const left = H.getState().session!.pausedLeftMs!
  assert.ok(left > 0)
  await tick(120)
  assert.equal(H.getState().session!.pausedLeftMs, left, 'en pausa el tiempo no corre')
  H.getState().extendTimer(60000)
  assert.equal(H.getState().session!.pausedLeftMs, left + 60000)
  H.getState().resumeTimer()
  await until(() => guests[1].getState().session!.pausedLeftMs === undefined)
  const ends = H.getState().session!.roundEndsAt!
  assert.ok(Math.abs(ends - (Date.now() + left + 60000)) < 500, 'al reanudar, el fin se recalcula')
  H.getState().extendTimer(300000)
  assert.ok(Math.abs(H.getState().session!.roundEndsAt! - (ends + 300000)) < 5)
  H.getState().pauseTimer()
  H.getState().advance()
  const s1 = H.getState().session!
  assert.equal(s1.phase, 'r2_evidence')
  assert.equal(s1.pausedLeftMs, undefined, 'al avanzar se limpia la pausa')
  assert.ok(s1.roundEndsAt && s1.roundEndsAt > Date.now())
  ok('reloj: pausar/reanudar/extender sincroniza; invitado no puede; avanzar limpia la pausa')

  // ---- reasignar personaje ----
  const sess = () => H.getState().session!
  const me = (i: number) => guests[i].getState().me!.id
  const charOf = (i: number) => sess().players.find((p) => p.id === me(i))!.characterId!
  const c0 = charOf(0), c1 = charOf(1)
  const secretOf = (id: string) => full.characters.find((c) => c.id === id)!.dossier.secretIdentity
  // invitado no puede
  guests[2].getState().reassignCharacter(me(2), c0)
  await tick()
  assert.notEqual(charOf(2), c0)
  // intercambio 0 <-> 1
  H.getState().reassignCharacter(me(0), c1)
  await until(() => guests[0].getState().kit?.character.id === c1 && guests[1].getState().kit?.character.id === c0)
  assert.equal(charOf(0), c1)
  assert.equal(charOf(1), c0)
  assert.ok(JSON.stringify(guests[0].getState().kit).includes(secretOf(c1)))
  assert.ok(!JSON.stringify(guests[0].getState().caseData).includes(secretOf(c0)), 'no queda el dossier viejo')
  ok('reasignar: intercambia personajes y cada uno recibe su dossier nuevo')

  // a un personaje libre (sin jugador)
  const used = new Set(sess().players.map((p) => p.characterId))
  const free = full.characters.find((c) => !used.has(c.id))
  if (free) {
    H.getState().reassignCharacter(me(2), free.id)
    await until(() => guests[2].getState().kit?.character.id === free.id)
    ok('reasignar a un personaje libre')
  }

  // en el veredicto ya no se puede cambiar
  const saved = sess().phase
  H.getState().advance(); H.getState().advance()
  assert.equal(sess().phase, 'verdict')
  const lockedBefore = charOf(0)
  H.getState().reassignCharacter(me(0), charOf(1))
  assert.equal(charOf(0), lockedBefore, 'en el veredicto no se reasigna')
  void saved
  ok('reasignar: bloqueado una vez abierto el veredicto')

  // ---- recuperar partida (el anfitrión recarga) ----
  const before = H.getState().session!
  H = mk(hostStorage)
  await H.getState().resume()
  await tick(100)
  const after = H.getState().session!
  assert.equal(H.getState().role, 'host')
  assert.equal(after.roomCode, before.roomCode)
  assert.equal(after.phase, before.phase)
  assert.deepEqual(after.players.map((p) => p.characterId), before.players.map((p) => p.characterId))
  H.getState().setCase(full) // la app vuelve a leer el archivo del caso, igual que acá
  assert.ok(H.getState().caseData, 'el anfitrión recupera el caso completo')
  H.getState().advance()
  await until(() => guests[0].getState().session!.phase === 'reveal')
  ok('recuperar: el anfitrión recarga y retoma sala, fase, personajes y control de los invitados')
  console.log('\nOK host tools')
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
