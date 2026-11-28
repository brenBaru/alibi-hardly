import { readFileSync } from 'node:fs'

const file = process.argv[2] ?? 'cases-src/caso-001.parte1.json'
const c = JSON.parse(readFileSync(file, 'utf8'))

let errors = 0
const ok = (m) => console.log('✅ ' + m)
const bad = (m) => { console.log('❌ ' + m); errors++ }
const check = (cond, okMsg, badMsg) => (cond ? ok(okMsg) : bad(badMsg))

const ID = /^[a-z0-9_]{2,40}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }

const chars = c.characters
const charIds = new Set(chars.map((x) => x.id))
const locIds = new Set(c.locations.map((x) => x.id))
const stmts = chars.flatMap((ch) => ch.dossier.schedule.map((s) => ({ ...s, owner: ch.id })))
const stmtIds = new Set(stmts.map((s) => s.id))
const real = (s) => (s.isTrue ? s.locationId : s.trueLocationId)

// 1. Ids únicos y con formato válido
const allIds = [
  c.id,
  ...c.locations.map((x) => x.id),
  ...chars.map((x) => x.id),
  ...stmts.map((x) => x.id),
  ...chars.flatMap((ch) => ch.dossier.observations.map((o) => o.id)),
  ...chars.flatMap((ch) => ch.dossier.objectives.map((o) => o.id)),
  ...c.clues.map((x) => x.id),
]
check(allIds.every((i) => ID.test(i)), 'Todos los ids tienen formato válido', 'Hay ids con formato inválido')
check(new Set(allIds).size === allIds.length, 'No hay ids repetidos', 'Hay ids repetidos: ' + allIds.filter((v, i) => allIds.indexOf(v) !== i).join(', '))

// 2. Cantidad de jugadores y objetivos
check(chars.length >= c.meta.players.min && chars.length <= c.meta.players.max,
  `Cantidad de personajes (${chars.length}) dentro de ${c.meta.players.min}-${c.meta.players.max} jugadores`,
  'La cantidad de personajes no coincide con players.min/max')
check(chars.every((ch) => ch.dossier.objectives.length === 2), 'Cada personaje tiene exactamente 2 objetivos', 'Hay personajes sin 2 objetivos')

// 3. Cronogramas completos, sin huecos ni solapamientos
const start = min(c.meta.timeframe.start)
const end = min(c.meta.timeframe.end)
let scheduleOk = true
for (const ch of chars) {
  const list = [...ch.dossier.schedule].sort((a, b) => min(a.from) - min(b.from))
  let cursor = start
  for (const s of list) {
    if (!TIME.test(s.from) || !TIME.test(s.to)) { bad(`${s.id}: horario con formato inválido`); scheduleOk = false; continue }
    if (min(s.from) >= min(s.to)) { bad(`${s.id}: from debe ser menor que to`); scheduleOk = false }
    if (min(s.from) !== cursor) { bad(`${ch.id}: hueco o solapamiento antes de ${s.id} (esperaba ${cursor}, empieza ${min(s.from)})`); scheduleOk = false }
    cursor = min(s.to)
  }
  if (cursor !== end) { bad(`${ch.id}: el cronograma no llega hasta ${c.meta.timeframe.end}`); scheduleOk = false }
}
if (scheduleOk) ok('Los cronogramas de los 8 personajes cubren 20:00–23:00 sin huecos ni solapamientos')

// 4. Referencias a lugares y personajes
let refsOk = true
for (const s of stmts) {
  if (!locIds.has(s.locationId)) { bad(`${s.id}: locationId inexistente`); refsOk = false }
  if (s.trueLocationId && !locIds.has(s.trueLocationId)) { bad(`${s.id}: trueLocationId inexistente`); refsOk = false }
  for (const w of s.witnessIds ?? []) if (!charIds.has(w) || w === s.owner) { bad(`${s.id}: testigo inválido ${w}`); refsOk = false }
}
for (const ch of chars) for (const o of ch.dossier.observations) {
  if (!charIds.has(o.aboutCharacterId) || o.aboutCharacterId === ch.id) { bad(`${o.id}: personaje observado inválido`); refsOk = false }
  if (!locIds.has(o.locationId)) { bad(`${o.id}: locationId inexistente`); refsOk = false }
}
for (const cl of c.clues) {
  if (cl.locationId && !locIds.has(cl.locationId)) { bad(`${cl.id}: locationId inexistente`); refsOk = false }
  for (const r of cl.relatedCharacterIds ?? []) if (!charIds.has(r)) { bad(`${cl.id}: personaje inexistente ${r}`); refsOk = false }
  for (const r of cl.refutesStatementIds ?? []) if (!stmtIds.has(r)) { bad(`${cl.id}: statement inexistente ${r}`); refsOk = false }
}
if (refsOk) ok('Todas las referencias (lugares, personajes, testigos, statements) existen')

// 5. Mentiras bien formadas
const lies = stmts.filter((s) => !s.isTrue)
check(lies.every((s) => s.trueActivity && s.trueLocationId && s.trueLocationId !== s.locationId),
  `Las ${lies.length} mentiras tienen actividad y lugar reales distintos del declarado`,
  'Hay mentiras sin trueActivity/trueLocationId o con el mismo lugar')

// 6. Cada mentira está refutada por al menos una pista que no es red herring
const unrefuted = lies.filter((s) => !c.clues.some((cl) => !cl.isRedHerring && (cl.refutesStatementIds ?? []).includes(s.id)))
check(unrefuted.length === 0, 'Cada mentira tiene al menos una pista real que la refuta',
  'Mentiras sin pista que las refute: ' + unrefuted.map((s) => s.id).join(', '))

// 7. Las observaciones coinciden con el cronograma REAL del observado
const at = (id, t) => {
  const ch = chars.find((x) => x.id === id)
  const s = ch.dossier.schedule.find((x) => min(x.from) <= min(t) && min(t) < min(x.to))
  return s ? real(s) : null
}
let obsOk = true
for (const ch of chars) for (const o of ch.dossier.observations) {
  const where = at(o.aboutCharacterId, o.time)
  if (where !== o.locationId) { bad(`${o.id}: ${o.aboutCharacterId} a las ${o.time} estaba en «${where}», no en «${o.locationId}»`); obsOk = false }
}
if (obsOk) ok('Todas las observaciones coinciden con el cronograma real del observado')

// 8. Los testigos coinciden con el cronograma real
let witOk = true
for (const s of stmts) for (const w of s.witnessIds ?? []) {
  const wch = chars.find((x) => x.id === w)
  const match = wch.dossier.schedule.some((ws) =>
    real(ws) === real(s) && min(ws.from) < min(s.to) && min(ws.to) > min(s.from))
  if (!match) { bad(`${s.id}: el testigo ${w} no estuvo realmente en «${real(s)}» en ese horario`); witOk = false }
}
if (witOk) ok('Todos los testigos estuvieron realmente en el lugar y horario que se les atribuye')

// 9. Nadie observa o declara algo imposible en la ventana del crimen: tabla informativa
console.log('\n📍 Dónde estaba REALMENTE cada uno durante la ventana del crimen (21:30–22:00):')
const w0 = min(c.meta.timeframe.crimeWindow.from)
const w1 = min(c.meta.timeframe.crimeWindow.to)
for (const ch of chars) {
  const parts = ch.dossier.schedule
    .filter((s) => min(s.from) < w1 && min(s.to) > w0)
    .map((s) => `${s.from.slice(0, 5)}–${s.to.slice(0, 5)} ${real(s)}${s.isTrue ? '' : ' (MINTIÓ)'}`)
  console.log(`   ${ch.id.padEnd(9)} ${parts.join('  |  ')}`)
}

// 10. Resumen de pistas por ronda
console.log('\n🔎 Pistas por ronda:')
for (const r of [1, 2, 3]) {
  const ids = c.clues.filter((cl) => cl.unlock.round === r).map((cl) => cl.id)
  console.log(`   Ronda ${r}: ${ids.length} pistas`)
}

console.log(errors === 0 ? '\n🎉 PARTE 1 SIN ERRORES DE GUION' : `\n⚠️  ${errors} error(es) para corregir`)
process.exit(errors === 0 ? 0 : 1)
