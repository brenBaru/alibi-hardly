import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGameStore } from '../src/state/gameStore'
import type { GameTransport, TransportMessage, TransportStatus } from '../src/state/transport/GameTransport'
import { normalizeFree } from '../src/core/freeCase'
import { scoreFree } from '../src/core/scoringFree'

const raw = JSON.parse(readFileSync('/home/claude/proj/ejemplos/caso-rol-ejemplo.json', 'utf8'))
raw.characters.find((c: any) => c.id === 'julian').realName = 'Dari'
raw.characters.find((c: any) => c.id === 'gaston').realName = 'Marián'
const full = normalizeFree(raw)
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
  const realNow = Date.now.bind(Date)
  let skew = 0
  Date.now = () => realNow() + skew
  const hub = new Hub()
  const mk = () => createGameStore({ createTransport: () => new MemT(hub), storage: mem(), persistName: 'k' })
  const H = mk()
  const nicks = ['Dari', 'Marian', 'Ana', 'Beto', 'Cora']
  const guests = nicks.map(() => mk())
  H.getState().createSession({ caseFile: 'x.json', caseData: full, mode: 'A', teamsEnabled: false, hostNick: 'Host' })
  await tick()
  const code = H.getState().session!.roomCode
  for (const [i, g] of guests.entries()) assert.deepEqual(await g.getState().joinRoom(code, nicks[i]), { ok: true })
  const S = () => H.getState().session!
  const charOf = (nick: string) => S().players.find((p) => p.nick.toLowerCase().startsWith(nick.toLowerCase()))!.characterId

  // ---- inicio ----
  const idOf = (n: string) => S().players.find((p) => p.nick === n)!.id
  H.getState().startGame({ [idOf('Ana')]: 'rodolfo', [idOf('Beto')]: 'paula', [idOf('Cora')]: 'irene', [S().players[0].id]: 'marta' })
  await until(() => guests.every((g) => g.getState().kit))
  assert.equal(S().phase, 'play')
  assert.equal(charOf('Dari'), 'julian', 'asignación automática por nombre real')
  assert.equal(charOf('Marian'), 'gaston', 'sin importar tildes ni mayúsculas')
  ok('inicia en etapa 1; Dari→Julián y Marián→Gastón se asignan solos por nombre real')
  assert.ok(Math.abs(S().roundEndsAt! - (Date.now() + 12 * 60000)) < 2000, 'reloj de 12 min')
  assert.deepEqual(S().releasedClueIds, ['p_programa'], 'sale solo lo del minuto 0')

  // ---- grupos secretos y anti-spoiler ----
  const kitOf = (i: number) => guests[i].getState().kit!
  const planText = raw.groups[0].text, pressText = raw.groups[1].text
  assert.equal(kitOf(0).groups![0].text, planText)
  assert.equal(kitOf(1).groups![0].text, planText)
  assert.deepEqual(kitOf(0).groups![0].members.map((m) => m.name), ['Julián Ferrer', 'Gastón Peralta'])
  for (const i of [2, 3, 4]) {
    const mine = charOf(nicks[i])
    const dump = JSON.stringify(guests[i].getState().kit) + JSON.stringify(guests[i].getState().caseBase)
    if (mine !== 'paula' && mine !== 'rodolfo') assert.ok(!dump.includes(pressText), 'no ve el grupo ajeno')
    assert.ok(!dump.includes(planText), 'no ve el plan de los ladrones')
    assert.ok(!dump.includes('VOS TE LLEVASTE EL COLLAR'), 'no ve el secreto de Julián')
    assert.ok(!dump.includes(raw.reveal.text), 'no ve la revelación')
  }
  ok('los aliados reciben el mismo texto; los demás no ven grupos ajenos, secretos ni la verdad')

  // ---- pistas con horario ----
  const hasClue = (i: number, id: string) => JSON.stringify(guests[i].getState().caseData).includes(`"id":"${id}"`) && (guests[i].getState().caseData!.clues.some((c) => c.id === id))
  skew = 6 * 60000 + 1500
  await until(() => S().releasedClueIds!.includes('p_llaves'))
  const marta = guests.findIndex((_, i) => charOf(nicks[i]) === 'rodolfo')
  const others = guests.map((_, i) => i).filter((i) => i !== marta)
  await until(() => hasClue(marta, 'p_llaves'))
  for (const i of others) assert.ok(!guests[i].getState().caseData!.clues.some((c) => c.id === 'p_llaves'), 'la pista privada no llega a los demás')
  assert.ok(guests.every((g) => g.getState().caseData!.clues.some((c) => c.id === 'p_programa')), 'la pública sí llega a todos')
  ok('a los 6 min sale la pista privada solo para Rodolfo; la pública ya la tienen todos')

  // ---- pausa: no salen pistas ----
  H.getState().pauseTimer()
  skew += 20 * 60000
  await tick(1300)
  assert.equal(S().phase, 'play')
  assert.equal(S().releasedClueIds!.length, 2, 'en pausa no se destapa nada')
  skew -= 20 * 60000
  H.getState().resumeTimer()
  ok('en pausa no se destapan pistas')

  // ---- editar minutos ----
  const before = S().roundEndsAt!
  H.getState().setStageMinutes(0, 20)
  assert.equal(S().stageMinutes![0], 20)
  assert.ok(Math.abs(S().roundEndsAt! - (before + 8 * 60000)) < 5)
  H.getState().setStageMinutes(1, 30)
  assert.equal(S().stageMinutes![1], 30)
  ok('el anfitrión cambia los minutos de la etapa en curso y de las que vienen')

  // ---- soltar a mano + avanzar ----
  H.getState().releaseClue('p_foto')
  const paulaI = guests.findIndex((_, i) => charOf(nicks[i]) === 'paula')
  await until(() => hasClue(paulaI, 'p_foto'))
  H.getState().advance()
  assert.equal(S().stageIndex, 1)
  assert.ok(Math.abs(S().roundEndsAt! - (Date.now() + 30 * 60000)) < 2000, 'la etapa 2 usa los 30 min editados')
  assert.ok(S().releasedClueIds!.includes('p_vitrina_vacia'), 'lo del minuto 0 de la etapa 2 sale al entrar')
  H.getState().advance()
  assert.equal(S().stageIndex, 2)
  H.getState().advance()
  assert.equal(S().phase, 'verdict')
  ok('avanzar etapas: usa los minutos editados y destapa lo del minuto 0; la última lleva a la papeleta')

  // ---- papeleta ----
  const ownerOfNick = (n: string) => guests[nicks.indexOf(n)].getState().me!.id
  const ans = (l: string, c: string, m: string, t: string[]) => ({ culpritId: '', methodId: '', motiveId: '', keyClueId: '', answers: { q_ladron: [l], q_complice: [c], q_metodo: [m], q_trato: t } })
  // Ana acierta todo salvo el trato; Beto acierta el trato; Cora se equivoca de ladrón
  guests[2].getState().sealVerdict(ownerOfNick('Ana'), ans('julian', 'gaston', 'm_balde', ['paula', 'marta']))
  guests[3].getState().sealVerdict(ownerOfNick('Beto'), ans('julian', 'gaston', 'm_bolso', ['paula', 'rodolfo']))
  guests[4].getState().sealVerdict(ownerOfNick('Cora'), ans('marta', 'irene', 'm_balde', ['paula', 'irene']))
  await until(() => S().sealedOwnerIds.length === 3)
  H.getState().advance()
  assert.equal(S().phase, 'reveal')
  await until(() => guests.every((g) => g.getState().caseFull))
  const sc = (nick: string) => scoreFree(full, S(), S().results, S().players.find((p) => p.nick.toLowerCase().startsWith(nick.toLowerCase()))!.id)
  const ana = sc('Ana'), beto = sc('Beto')
  assert.equal(ana.lines.find((l) => l.label.includes('Quién se llevó'))!.points, 30)
  assert.equal(beto.lines.find((l) => l.label.includes('Cómo lo sacó'))!.points, 0)
  assert.equal(beto.lines.find((l) => l.label.includes('trato secreto'))!.points, 15)
  ok('papeleta: los guests sellan con respuestas y el anfitrión calcula los puntos por pregunta')

  // ---- objetivos automáticos ----
  const dari = sc('Dari'), marian = sc('Marian')
  // Julián: Ana y Beto lo señalaron → no cumplió «que nadie te señale»
  assert.equal(dari.objectives.find((o) => o.id === 'obj_nadie')!.ok, false)
  assert.equal(marian.objectives.find((o) => o.id === 'obj_nadie2')!.ok, false, 'Ana y Beto acertaron al cómplice')
  ok('objetivos «nadie acierta» se corrigen solos mirando la papeleta')
  Date.now = realNow
  console.log('\nOK juego de rol')
  process.exit(0)
}
main().catch((e) => { console.error(e); process.exit(1) })
