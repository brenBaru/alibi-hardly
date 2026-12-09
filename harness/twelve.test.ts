import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGameStore } from '../src/state/gameStore'
import type { GameTransport, TransportMessage, TransportStatus } from '../src/state/transport/GameTransport'
import type { MysteryCase } from '../src/core/caseTypes'

const full = JSON.parse(readFileSync('/home/claude/proj/ejemplos/caso-ejemplo-12.json', 'utf8')) as MysteryCase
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
  const mk = () => createGameStore({ createTransport: () => new MemT(hub), storage: mem(), persistName: 'k' })
  const H = mk()
  const guests = Array.from({ length: 11 }, () => mk())
  H.getState().createSession({ caseFile: 'x.json', caseData: full, mode: 'A', teamsEnabled: false, hostNick: 'Host' })
  await tick()
  const code = H.getState().session!.roomCode
  for (const [i, g] of guests.entries()) assert.deepEqual(await g.getState().joinRoom(code, 'J' + i), { ok: true })
  assert.equal(H.getState().session!.players.length, 12)
  ok('12 participantes (anfitrión + 11) entran a la sala')
  // asignación manual: cada uno elige un personaje, en orden inverso para que no sea casual
  const chars = [...full.characters].reverse()
  const choices: Record<string, string> = {}
  H.getState().session!.players.forEach((p, i) => (choices[p.id] = chars[i].id))
  H.getState().startGame(choices)
  await until(() => guests.every((g) => g.getState().kit))
  const sess = H.getState().session!
  for (const p of sess.players) assert.equal(p.characterId, choices[p.id], 'respeta la asignación manual')
  ok('la asignación manual de 12 personajes se respeta, incluido el culpable donde ella lo puso')
  const secrets = full.characters.map((c) => c.dossier.secretIdentity)
  for (const [i, g] of guests.entries()) {
    const mine = sess.players.find((p) => p.id === g.getState().me!.id)!.characterId!
    const dump = JSON.stringify(g.getState().kit) + JSON.stringify(g.getState().caseBase)
    full.characters.forEach((c, k) => { if (c.id !== mine) assert.ok(!dump.includes(secrets[k]), 'J' + i + ' ve el secreto de ' + c.id) })
    assert.ok(dump.includes(full.characters.find((c) => c.id === mine)!.dossier.secretIdentity))
  }
  ok('ninguno de los 11 invitados tiene los secretos de otro personaje')
  // asignación parcial: algunos manuales, el resto al azar, sin repetir
  console.log('\nOK 12 jugadores')
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
