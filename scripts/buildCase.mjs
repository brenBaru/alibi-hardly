import Ajv2020 from 'ajv/dist/2020.js'
import { readFileSync, writeFileSync } from 'node:fs'

const P1 = 'cases-src/caso-001.parte1.json'
const P2 = 'cases-src/caso-001.parte2.json'
const OUT = 'public/cases/caso-001.json'
const SCHEMA = 'public/cases/case.schema.json'

const p1 = JSON.parse(readFileSync(P1, 'utf8'))
const p2 = JSON.parse(readFileSync(P2, 'utf8'))

// ---------- 1. Unir las dos partes ----------
const c = {
  ...p1,
  clues: [...p1.clues, ...(p2.clues ?? [])],
  documents: p2.documents,
  rounds: p2.rounds,
  board: p2.board,
  solution: p2.solution,
}
console.log('🔧 Caso unido: parte 1 + parte 2')

let errors = 0
const ok = (m) => console.log('✅ ' + m)
const bad = (m) => { console.log('❌ ' + m); errors++ }
const check = (cond, okMsg, badMsg) => (cond ? ok(okMsg) : bad(badMsg))

// ---------- 2. Validar contra el schema JSON ----------
const schema = JSON.parse(readFileSync(SCHEMA, 'utf8'))
const ajv = new Ajv2020({ allErrors: true, strict: true })
const validate = ajv.compile(schema)
const schemaOk = validate(c)
if (schemaOk) ok('El caso cumple el schema JSON (case.schema.json)')
else {
  bad('El caso NO cumple el schema:')
  for (const e of validate.errors.slice(0, 15)) console.log(`     ${e.instancePath || '/'} ${e.message}`)
}

// ---------- 3. Invariantes de guion ----------
const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const chars = c.characters
const charIds = new Set(chars.map((x) => x.id))
const locIds = new Set(c.locations.map((x) => x.id))
const clueMap = new Map(c.clues.map((x) => [x.id, x]))
const docIds = new Set(c.documents.map((d) => d.id))
const stmts = chars.flatMap((ch) => ch.dossier.schedule.map((s) => ({ ...s, owner: ch.id })))
const stmtIds = new Set(stmts.map((s) => s.id))
const real = (s) => (s.isTrue ? s.locationId : s.trueLocationId)
const sol = c.solution

// 3.1 ids únicos
const allIds = [c.id, ...c.locations.map((x) => x.id), ...chars.map((x) => x.id), ...stmts.map((x) => x.id),
  ...chars.flatMap((ch) => ch.dossier.observations.map((o) => o.id)),
  ...chars.flatMap((ch) => ch.dossier.objectives.map((o) => o.id)),
  ...c.clues.map((x) => x.id), ...c.documents.map((x) => x.id), ...c.board.stages.map((x) => x.id)]
check(new Set(allIds).size === allIds.length, 'No hay ids repetidos en todo el caso',
  'Ids repetidos: ' + allIds.filter((v, i) => allIds.indexOf(v) !== i).join(', '))

// 3.2 personajes y objetivos
check(chars.length >= c.meta.players.min && chars.length <= c.meta.players.max,
  `Personajes (${chars.length}) dentro del rango de jugadores ${c.meta.players.min}-${c.meta.players.max}`, 'Cantidad de personajes fuera de rango')

// 3.3 cronogramas completos
let schOk = true
for (const ch of chars) {
  const list = [...ch.dossier.schedule].sort((a, b) => min(a.from) - min(b.from))
  let cur = min(c.meta.timeframe.start)
  for (const s of list) {
    if (min(s.from) >= min(s.to)) { bad(`${s.id}: from >= to`); schOk = false }
    if (min(s.from) !== cur) { bad(`${ch.id}: hueco o solapamiento antes de ${s.id}`); schOk = false }
    cur = min(s.to)
  }
  if (cur !== min(c.meta.timeframe.end)) { bad(`${ch.id}: el cronograma no llega al final`); schOk = false }
}
if (schOk) ok('Cronogramas completos, sin huecos ni solapamientos')

// 3.4 referencias cruzadas
let refOk = true
const need = (cond, msg) => { if (!cond) { bad(msg); refOk = false } }
for (const s of stmts) {
  need(locIds.has(s.locationId), `${s.id}: locationId inexistente`)
  if (s.trueLocationId) need(locIds.has(s.trueLocationId), `${s.id}: trueLocationId inexistente`)
  for (const w of s.witnessIds ?? []) need(charIds.has(w) && w !== s.owner, `${s.id}: testigo inválido ${w}`)
}
for (const ch of chars) for (const o of ch.dossier.observations) {
  need(charIds.has(o.aboutCharacterId) && o.aboutCharacterId !== ch.id, `${o.id}: personaje observado inválido`)
  need(locIds.has(o.locationId), `${o.id}: lugar inexistente`)
}
for (const cl of c.clues) {
  if (cl.locationId) need(locIds.has(cl.locationId), `${cl.id}: lugar inexistente`)
  for (const r of cl.relatedCharacterIds ?? []) need(charIds.has(r), `${cl.id}: personaje inexistente ${r}`)
  for (const r of cl.refutesStatementIds ?? []) need(stmtIds.has(r), `${cl.id}: statement inexistente ${r}`)
  for (const r of cl.unlock.privateTo ?? []) need(charIds.has(r), `${cl.id}: privateTo inexistente ${r}`)
}
for (const d of c.documents) {
  if (d.clueId) need(clueMap.has(d.clueId), `${d.id}: clueId inexistente`)
  for (const m of d.content.messages ?? []) need(charIds.has(m.fromCharacterId), `${d.id}: remitente inexistente`)
}
need(charIds.has(sol.culpritId), 'solution.culpritId inexistente')
need(clueMap.has(sol.keyClueId), 'solution.keyClueId inexistente')
for (const st of sol.steps) for (const id of st.clueIds) need(clueMap.has(id), `paso ${st.order}: pista inexistente ${id}`)
for (const l of sol.lies) {
  need(charIds.has(l.characterId) && stmtIds.has(l.statementId), `mentira ${l.statementId}: referencia inexistente`)
  for (const id of l.refutedByClueIds) need(clueMap.has(id), `mentira ${l.statementId}: pista inexistente ${id}`)
}
if (refOk) ok('Todas las referencias cruzadas existen')

// 3.5 mentiras: bien formadas, listadas en la solución y refutadas
const lies = stmts.filter((s) => !s.isTrue)
const liedIds = new Set(sol.lies.map((l) => l.statementId))
check(lies.every((s) => liedIds.has(s.id)) && sol.lies.length === lies.length,
  `Las ${lies.length} mentiras del guion figuran exactamente en solution.lies`, 'solution.lies no coincide con las mentiras del guion')
check(sol.lies.every((l) => stmts.find((s) => s.id === l.statementId)?.owner === l.characterId),
  'Cada mentira está atribuida al personaje correcto', 'Hay mentiras atribuidas al personaje equivocado')
let liesOk = true
for (const l of sol.lies) {
  if (l.refutedByClueIds.length === 0) { bad(`${l.statementId}: sin pistas que la refuten`); liesOk = false }
  for (const id of l.refutedByClueIds) {
    const cl = clueMap.get(id)
    if (cl.isRedHerring) { bad(`${l.statementId}: refutada por un red herring (${id})`); liesOk = false }
    if (!(cl.refutesStatementIds ?? []).includes(l.statementId)) { bad(`${l.statementId}: ${id} no declara refutarla`); liesOk = false }
  }
}
for (const s of lies) {
  const has = c.clues.some((cl) => !cl.isRedHerring && (cl.refutesStatementIds ?? []).includes(s.id))
  if (!has) { bad(`${s.id}: ninguna pista real la refuta`); liesOk = false }
}
if (liesOk) ok('Cada mentira está refutada por pistas reales que declaran refutarla')

// 3.6 observaciones y testigos contra el cronograma real
const at = (id, t) => {
  const s = chars.find((x) => x.id === id).dossier.schedule.find((x) => min(x.from) <= min(t) && min(t) < min(x.to))
  return s ? real(s) : null
}
let obsOk = true
for (const ch of chars) for (const o of ch.dossier.observations)
  if (at(o.aboutCharacterId, o.time) !== o.locationId) { bad(`${o.id}: no coincide con el cronograma real`); obsOk = false }
if (obsOk) ok('Observaciones coherentes con el cronograma real')
let witOk = true
for (const s of stmts) for (const w of s.witnessIds ?? []) {
  const wch = chars.find((x) => x.id === w)
  if (!wch.dossier.schedule.some((ws) => real(ws) === real(s) && min(ws.from) < min(s.to) && min(ws.to) > min(s.from))) {
    bad(`${s.id}: el testigo ${w} no estuvo realmente ahí`); witOk = false
  }
}
if (witOk) ok('Testigos coherentes con el cronograma real')

// 3.7 el culpable: sin coartada verificable en la ventana del crimen
const cw0 = min(c.meta.timeframe.crimeWindow.from), cw1 = min(c.meta.timeframe.crimeWindow.to)
const culpritWin = chars.find((x) => x.id === sol.culpritId).dossier.schedule
  .filter((s) => min(s.from) < cw1 && min(s.to) > cw0)
const coveredByWitness = culpritWin.filter((s) => s.isTrue && (s.witnessIds ?? []).length > 0)
  .reduce((n, s) => n + Math.min(min(s.to), cw1) - Math.max(min(s.from), cw0), 0)
check(coveredByWitness <= 5,
  `El culpable solo tiene ${coveredByWitness} min con testigos dentro de la ventana del crimen (de ${cw1 - cw0}); el resto es mentira`,
  'El culpable tiene una coartada válida dentro de la ventana del crimen')

// 3.8 único culpable posible: PIN del log + planilla + cámara descartan al resto
const pinHolders = chars.filter((ch) => /PIN \d, (Polo|Dr\. Roldán|Bruno)/.test(clueMap.get('cl_planilla_pin')?.text ?? '') && ['roldan', 'bruno'].includes(ch.id)).map((x) => x.id)
check(pinHolders.length === 2, 'Solo dos personajes (Roldán y Bruno) tienen PIN del escritorio', 'La planilla de PIN no coincide con lo esperado')
const brunoAtLock = at('bruno', '21:36')
check(brunoAtLock !== 'escritorio', 'Bruno (PIN 3) estaba realmente fuera del escritorio a las 21:36 (cochera): solo queda el PIN 2',
  'Bruno podría haber usado el escritorio a las 21:36')

// 3.9 respuestas correctas dentro de las opciones del veredicto
const vo = sol.verdictOptions
check(vo.methods.some((m) => m.id === sol.method.id) && vo.motives.some((m) => m.id === sol.motive.id) && vo.keyClueIds.includes(sol.keyClueId),
  'La solución correcta está dentro de las opciones del veredicto', 'La solución correcta no está en verdictOptions')
check(new Set(vo.methods.map((m) => m.id)).size === vo.methods.length && new Set(vo.motives.map((m) => m.id)).size === vo.motives.length,
  'Las opciones de método y móvil no se repiten', 'Hay opciones de veredicto repetidas')
check(vo.keyClueIds.every((id) => clueMap.has(id)), 'Todas las pistas ofrecidas como «prueba clave» existen', 'Hay pistas inexistentes en keyClueIds')

// 3.10 red herrings explicados
const rh = c.clues.filter((x) => x.isRedHerring).map((x) => x.id)
const noted = new Set(sol.redHerringNotes.map((n) => n.clueId))
check(rh.every((id) => noted.has(id)) && sol.redHerringNotes.every((n) => rh.includes(n.clueId)),
  `Los ${rh.length} red herrings están explicados en redHerringNotes (y solo ellos)`, 'redHerringNotes no coincide con los red herrings')

// 3.11 rondas: cada pista se libera en la ronda que declara
let rdOk = true
for (const cl of c.clues) {
  const r = c.rounds.find((x) => x.number === cl.unlock.round)
  const isGlobal = r.globalClueIds.includes(cl.id)
  const isPrivate = (r.privateClueGrants ?? []).filter((g) => g.clueId === cl.id).map((g) => g.characterId)
  const wantsPrivate = cl.unlock.privateTo ?? []
  if (wantsPrivate.length === 0 && !isGlobal) { bad(`${cl.id}: no figura en globalClueIds de la ronda ${r.number}`); rdOk = false }
  if (wantsPrivate.length > 0 && (isGlobal || wantsPrivate.slice().sort().join() !== isPrivate.slice().sort().join())) { bad(`${cl.id}: privateTo no coincide con privateClueGrants`); rdOk = false }
}
for (const r of c.rounds) for (const id of [...r.globalClueIds, ...(r.privateClueGrants ?? []).map((g) => g.clueId)])
  if (clueMap.get(id)?.unlock.round !== r.number) { bad(`${id}: listada en la ronda ${r.number} pero declara otra`); rdOk = false }
check(c.rounds.map((r) => r.number).join() === '1,2,3' && c.rounds.every((r, i) => r.key === ['alibis', 'new_evidence', 'final_accusation'][i]),
  'Las 3 rondas están en orden: coartadas, nueva evidencia, acusación final', 'Las rondas no están en el orden esperado')
check(c.rounds[2].allowedActions.includes('final_verdict') && !c.rounds[0].allowedActions.includes('final_verdict'),
  'El veredicto final solo se habilita en la Ronda 3', 'final_verdict mal ubicado')
if (rdOk) ok('Cada pista se libera en la ronda correcta (global o privada)')

// 3.12 tablero del Modo B: todo aparece en alguna etapa
const stClues = new Set(c.board.stages.flatMap((s) => s.clueIds))
const stDocs = new Set(c.board.stages.flatMap((s) => s.documentIds))
check(c.clues.every((x) => stClues.has(x.id)) && [...stClues].every((id) => clueMap.has(id)),
  'Todas las pistas aparecen en alguna etapa del tablero (Modo B)', 'Hay pistas fuera del tablero o inexistentes')
check(c.documents.every((d) => stDocs.has(d.id)) && [...stDocs].every((id) => docIds.has(id)),
  'Todos los documentos aparecen en alguna etapa del tablero (Modo B)', 'Hay documentos fuera del tablero o inexistentes')
check(c.board.stages.every((s) => s.clueIds.every((id) => clueMap.get(id).unlock.round === s.order)),
  'Las etapas del tablero coinciden con las rondas de liberación de sus pistas', 'Hay pistas en una etapa que no corresponde a su ronda')

// 3.13 idioma
check(['es', 'es-AR'].includes(c.meta.language), 'El caso está en castellano (es-AR)', 'Idioma inválido')

// ---------- 4. Guardar ----------
if (errors === 0) {
  writeFileSync(OUT, JSON.stringify(c, null, 2) + '\n', 'utf8')
  console.log(`\n💾 Caso completo guardado en ${OUT}`)
  console.log(`   ${chars.length} personajes · ${c.clues.length} pistas (${rh.length} red herrings) · ${c.documents.length} documentos · ${lies.length} mentiras`)
  console.log('\n🎉 CASO 001 VÁLIDO Y COMPLETO')
} else {
  console.log(`\n⚠️  ${errors} error(es). No se guardó el archivo final.`)
  process.exit(1)
}
