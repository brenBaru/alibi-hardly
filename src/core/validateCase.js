// Validador genérico de casos de Alibi? Hardly.
// Es JavaScript simple a propósito: lo usan la app (al cargar un caso propio) y la terminal (scripts/validarCaso.mjs).
// Devuelve { errors, warnings, summary }. Con errors.length > 0 el caso NO se puede jugar.

const ID = /^[a-z0-9_]{2,40}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const CLUE_TYPES = ['physical', 'testimony', 'document', 'digital', 'forensic']
const DOC_KINDS = ['chat', 'note', 'receipt', 'email', 'photo_caption', 'log']
const ACTIONS = ['notebook', 'stamp_liar', 'share_clue', 'private_chat_irl', 'final_verdict']
const ROUND_KEYS = ['alibis', 'new_evidence', 'final_accusation']
const OBJ_TYPES = ['social', 'deception', 'negotiation', 'discovery']

/** Tope absoluto de jugadores por caso (para que la sala y el ranking sigan siendo manejables). */
export const ABSOLUTE_MAX_PLAYERS = 30

const min = (t) => {
  const [h, m] = String(t).split(':').map(Number)
  return h * 60 + m
}
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const isStr = (v) => typeof v === 'string' && v.trim().length > 0
const isNum = (v) => typeof v === 'number' && Number.isFinite(v)
const isTime = (v) => typeof v === 'string' && TIME.test(v)
const arr = (v) => (Array.isArray(v) ? v : [])

/** Cantidad máxima real de jugadores: en Modo A cada jugador necesita un personaje propio. */
export function playerCap(caseData, mode) {
  const max = caseData.meta.players.max
  return mode === 'A' ? Math.min(max, caseData.characters.length) : max
}

export function validateCase(c) {
  const errors = []
  const warnings = []
  const bad = (m) => errors.push(m)
  const warn = (m) => warnings.push(m)
  const need = (cond, m) => {
    if (!cond) bad(m)
    return !!cond
  }

  if (!isObj(c)) {
    return { errors: ['El archivo no contiene un caso (se esperaba un objeto JSON).'], warnings, summary: null }
  }
  if (c.kind === 'free') return validateFreeCase(c)

  // ---------- 1. Estructura ----------
  const top = ['id', 'meta', 'locations', 'characters', 'clues', 'documents', 'rounds', 'board', 'solution']
  const missing = top.filter((k) => c[k] === undefined)
  if (missing.length) {
    return { errors: [`Faltan secciones obligatorias: ${missing.join(', ')}.`], warnings, summary: null }
  }
  need(isStr(c.id), 'El caso necesita un «id» de texto.')
  const m = c.meta
  if (need(isObj(m), '«meta» tiene que ser un objeto.')) {
    for (const k of ['title', 'tagline', 'setting', 'intro']) need(isStr(m[k]), `meta.${k} es obligatorio (texto).`)
    need(isNum(m.durationMin) && m.durationMin > 0, 'meta.durationMin tiene que ser un número de minutos.')
    need(['easy', 'medium', 'hard'].includes(m.difficulty), 'meta.difficulty tiene que ser easy, medium o hard.')
    if (need(isObj(m.players), 'meta.players tiene que tener min y max.')) {
      const { min: pmin, max: pmax } = m.players
      if (need(Number.isInteger(pmin) && Number.isInteger(pmax) && pmin >= 1, 'meta.players.min y max tienen que ser números enteros.')) {
        need(pmin <= pmax, 'meta.players.min no puede ser mayor que max.')
        need(pmax <= ABSOLUTE_MAX_PLAYERS, `meta.players.max no puede superar ${ABSOLUTE_MAX_PLAYERS} jugadores.`)
        if (pmax > 16) warn(`Con ${pmax} jugadores el ranking y las listas quedan largos; está permitido, pero probalo.`)
      }
    }
    if (need(isObj(m.timeframe), 'meta.timeframe es obligatorio.')) {
      const t = m.timeframe
      need(isTime(t.start) && isTime(t.end) && min(t.start) < min(t.end), 'meta.timeframe.start y end tienen que ser horas HH:MM y start < end.')
      need(
        isObj(t.crimeWindow) && isTime(t.crimeWindow.from) && isTime(t.crimeWindow.to) && min(t.crimeWindow.from) < min(t.crimeWindow.to),
        'meta.timeframe.crimeWindow necesita from y to (HH:MM) con from < to.',
      )
    }
    if (m.language && !String(m.language).toLowerCase().startsWith('es')) warn('El idioma del caso no es castellano; la interfaz de la app sí lo está.')
  }

  const locs = arr(c.locations)
  const chars = arr(c.characters)
  const clues = arr(c.clues)
  const docs = arr(c.documents)
  const rounds = arr(c.rounds)
  const stages = arr(c.board?.stages)
  need(Array.isArray(c.locations) && locs.length >= 2, 'Tiene que haber al menos 2 lugares.')
  need(Array.isArray(c.characters) && chars.length >= 3, 'Tiene que haber al menos 3 personajes.')
  need(Array.isArray(c.clues) && clues.length >= 3, 'Tiene que haber al menos 3 pistas.')
  need(Array.isArray(c.documents), '«documents» tiene que ser una lista (puede estar vacía).')
  need(stages.length >= 1, 'board.stages necesita al menos una etapa (es el tablero del Modo B).')

  locs.forEach((l, i) => need(isObj(l) && isStr(l.id) && isStr(l.name), `locations[${i}] necesita id y name.`))
  chars.forEach((ch, i) => {
    const p = `characters[${i}]${isStr(ch?.id) ? ` («${ch.id}»)` : ''}`
    if (!need(isObj(ch), `${p} no es un objeto.`)) return
    for (const k of ['id', 'name', 'role', 'publicBio']) need(isStr(ch[k]), `${p}: falta «${k}».`)
    need(isObj(ch.avatar) && isStr(ch.avatar.emoji) && isStr(ch.avatar.color), `${p}: avatar necesita emoji y color.`)
    const d = ch.dossier
    if (!need(isObj(d), `${p}: falta el dossier.`)) return
    need(isStr(d.secretIdentity), `${p}: dossier.secretIdentity es obligatorio.`)
    need(Array.isArray(d.schedule) && d.schedule.length > 0, `${p}: el cronograma está vacío.`)
    need(Array.isArray(d.observations), `${p}: dossier.observations tiene que ser una lista.`)
    need(Array.isArray(d.objectives) && d.objectives.length >= 1, `${p}: necesita al menos 1 objetivo secreto.`)
    if (arr(d.objectives).length !== 2) warn(`${p}: lo recomendado son 2 objetivos secretos (tiene ${arr(d.objectives).length}).`)
    arr(d.schedule).forEach((s, j) => {
      const q = `${p}, cronograma ${j + 1}`
      need(isObj(s) && isStr(s.id) && isStr(s.locationId) && isStr(s.claimedActivity) && typeof s.isTrue === 'boolean', `${q}: necesita id, locationId, claimedActivity e isTrue (true/false).`)
      need(isTime(s?.from) && isTime(s?.to), `${q}: from y to tienen que ser HH:MM.`)
    })
    arr(d.objectives).forEach((o, j) => {
      need(isObj(o) && isStr(o.id) && isStr(o.text) && isNum(o.points), `${p}, objetivo ${j + 1}: necesita id, text y points.`)
      if (isObj(o) && !OBJ_TYPES.includes(o.type)) warn(`${p}, objetivo ${j + 1}: type debería ser ${OBJ_TYPES.join(', ')}.`)
    })
  })
  clues.forEach((cl, i) => {
    const p = `pistas[${i}]${isStr(cl?.id) ? ` («${cl.id}»)` : ''}`
    if (!need(isObj(cl), `${p} no es un objeto.`)) return
    need(isStr(cl.id) && isStr(cl.title) && isStr(cl.text), `${p}: necesita id, title y text.`)
    need(CLUE_TYPES.includes(cl.type), `${p}: type tiene que ser ${CLUE_TYPES.join(', ')}.`)
    need(typeof cl.isRedHerring === 'boolean', `${p}: isRedHerring tiene que ser true o false.`)
    need(isObj(cl.unlock) && [1, 2, 3].includes(cl.unlock.round), `${p}: unlock.round tiene que ser 1, 2 o 3.`)
  })
  docs.forEach((d, i) => {
    const p = `documentos[${i}]${isStr(d?.id) ? ` («${d.id}»)` : ''}`
    if (!need(isObj(d), `${p} no es un objeto.`)) return
    need(isStr(d.id) && isStr(d.title), `${p}: necesita id y title.`)
    need(DOC_KINDS.includes(d.kind), `${p}: kind tiene que ser ${DOC_KINDS.join(', ')}.`)
    need(isObj(d.content) && (isStr(d.content.text) || arr(d.content.messages).length > 0), `${p}: content necesita text o messages.`)
    arr(d.content?.messages).forEach((msg, j) => need(isObj(msg) && isStr(msg.fromCharacterId) && isStr(msg.text) && isTime(msg.time), `${p}, mensaje ${j + 1}: necesita fromCharacterId, time (HH:MM) y text.`))
  })
  if (need(rounds.length === 3, 'Tiene que haber exactamente 3 rondas (coartadas, nueva evidencia, acusación final).')) {
    rounds.forEach((r, i) => {
      const p = `ronda ${i + 1}`
      need(r.number === i + 1, `${p}: number tiene que ser ${i + 1}.`)
      need(r.key === ROUND_KEYS[i], `${p}: key tiene que ser «${ROUND_KEYS[i]}».`)
      need(isStr(r.title) && isStr(r.hostScript) && isNum(r.durationMin) && r.durationMin > 0, `${p}: necesita title, hostScript y durationMin.`)
      need(Array.isArray(r.prompts) && r.prompts.length > 0 && Array.isArray(r.globalClueIds), `${p}: necesita prompts (lista) y globalClueIds (lista).`)
      need(Array.isArray(r.allowedActions) && r.allowedActions.every((a) => ACTIONS.includes(a)), `${p}: allowedActions tiene valores inválidos.`)
    })
    need(arr(rounds[2].allowedActions).includes('final_verdict') && !arr(rounds[0].allowedActions).includes('final_verdict'), 'final_verdict solo se habilita en la ronda 3.')
  }
  stages.forEach((s, i) => need(isObj(s) && isStr(s.id) && isStr(s.title) && isNum(s.order) && Array.isArray(s.clueIds) && Array.isArray(s.documentIds), `board.stages[${i}] necesita id, title, order, clueIds y documentIds.`))
  const sol = c.solution
  if (need(isObj(sol), '«solution» es obligatorio.')) {
    need(isStr(sol.culpritId) && isStr(sol.keyClueId), 'solution necesita culpritId y keyClueId.')
    need(isObj(sol.method) && isStr(sol.method.id) && isStr(sol.method.label), 'solution.method necesita id y label.')
    need(isObj(sol.motive) && isStr(sol.motive.id) && isStr(sol.motive.label), 'solution.motive necesita id y label.')
    const vo = sol.verdictOptions
    if (need(isObj(vo) && Array.isArray(vo.methods) && Array.isArray(vo.motives) && Array.isArray(vo.keyClueIds), 'solution.verdictOptions necesita methods, motives y keyClueIds.')) {
      need(vo.methods.length >= 2 && vo.motives.length >= 2 && vo.keyClueIds.length >= 2, 'Cada lista de opciones del veredicto necesita al menos 2 opciones.')
    }
    need(Array.isArray(sol.steps) && sol.steps.length > 0, 'solution.steps (el paso a paso de la revelación) no puede estar vacío.')
    need(Array.isArray(sol.lies), 'solution.lies tiene que ser una lista.')
    need(Array.isArray(sol.redHerringNotes), 'solution.redHerringNotes tiene que ser una lista.')
    const sc = sol.scoring
    need(isObj(sc) && ['culprit', 'method', 'motive', 'keyClue', 'correctLiarStamp', 'wrongLiarStamp'].every((k) => isNum(sc[k])), 'solution.scoring necesita culprit, method, motive, keyClue, correctLiarStamp y wrongLiarStamp (números).')
  }

  // Si la estructura está rota, no sigo con los chequeos de lógica (darían errores en cascada).
  if (errors.length > 0) return { errors, warnings, summary: null }

  // ---------- 2. Ids ----------
  const stmts = chars.flatMap((ch) => ch.dossier.schedule.map((s) => ({ ...s, owner: ch.id })))
  const obs = chars.flatMap((ch) => ch.dossier.observations.map((o) => ({ ...o, owner: ch.id })))
  const objs = chars.flatMap((ch) => ch.dossier.objectives)
  const allIds = [c.id, ...locs.map((x) => x.id), ...chars.map((x) => x.id), ...stmts.map((x) => x.id), ...obs.map((x) => x.id), ...objs.map((x) => x.id), ...clues.map((x) => x.id), ...docs.map((x) => x.id), ...stages.map((x) => x.id)]
  const dup = allIds.filter((v, i) => allIds.indexOf(v) !== i)
  need(dup.length === 0, `Hay ids repetidos: ${[...new Set(dup)].join(', ')}. Cada id tiene que ser único en todo el caso.`)
  const oddIds = allIds.filter((i) => !ID.test(i))
  if (oddIds.length) warn(`Ids con formato poco seguro (usá minúsculas, números y guion bajo): ${[...new Set(oddIds)].slice(0, 6).join(', ')}.`)

  const charIds = new Set(chars.map((x) => x.id))
  const locIds = new Set(locs.map((x) => x.id))
  const clueMap = new Map(clues.map((x) => [x.id, x]))
  const stmtIds = new Set(stmts.map((x) => x.id))
  const docIds = new Set(docs.map((x) => x.id))
  const real = (s) => (s.isTrue ? s.locationId : s.trueLocationId)

  // ---------- 3. Jugadores ----------
  need(chars.length >= m.players.min, `Hay ${chars.length} personajes pero el mínimo de jugadores es ${m.players.min}: en Modo A cada jugador necesita su propio personaje.`)
  if (chars.length < m.players.max) {
    warn(`meta.players.max es ${m.players.max} pero hay ${chars.length} personajes: en Modo A solo podrán jugar ${chars.length} (en Modo B sí ${m.players.max}). Agregá personajes si querés más jugadores en Modo A.`)
  }

  // ---------- 4. Cronogramas completos ----------
  const start = min(m.timeframe.start)
  const end = min(m.timeframe.end)
  for (const ch of chars) {
    const list = [...ch.dossier.schedule].sort((a, b) => min(a.from) - min(b.from))
    let cursor = start
    for (const s of list) {
      need(min(s.from) < min(s.to), `${s.id}: «from» tiene que ser menor que «to».`)
      if (min(s.from) !== cursor) bad(`${ch.name}: hay un hueco o solapamiento en el cronograma antes de ${s.id} (esperaba ${fmt(cursor)}, empieza ${s.from}).`)
      cursor = min(s.to)
    }
    if (cursor !== end) bad(`${ch.name}: el cronograma termina ${fmt(cursor)} y tendría que llegar hasta ${m.timeframe.end}.`)
  }

  // ---------- 5. Referencias ----------
  for (const s of stmts) {
    need(locIds.has(s.locationId), `${s.id}: el lugar «${s.locationId}» no existe.`)
    if (s.trueLocationId) need(locIds.has(s.trueLocationId), `${s.id}: trueLocationId «${s.trueLocationId}» no existe.`)
    for (const w of s.witnessIds ?? []) need(charIds.has(w) && w !== s.owner, `${s.id}: testigo inválido «${w}».`)
    if (!s.isTrue) need(isStr(s.trueActivity) && isStr(s.trueLocationId) && s.trueLocationId !== s.locationId, `${s.id}: una mentira necesita trueActivity y un trueLocationId distinto del lugar declarado.`)
  }
  for (const o of obs) {
    need(charIds.has(o.aboutCharacterId) && o.aboutCharacterId !== o.owner, `${o.id}: personaje observado inválido «${o.aboutCharacterId}».`)
    need(locIds.has(o.locationId), `${o.id}: el lugar «${o.locationId}» no existe.`)
    need(isTime(o.time) && isStr(o.text), `${o.id}: necesita time (HH:MM) y text.`)
  }
  for (const cl of clues) {
    if (cl.locationId) need(locIds.has(cl.locationId), `${cl.id}: el lugar «${cl.locationId}» no existe.`)
    for (const r of cl.relatedCharacterIds ?? []) need(charIds.has(r), `${cl.id}: personaje inexistente «${r}».`)
    for (const r of cl.refutesStatementIds ?? []) need(stmtIds.has(r), `${cl.id}: refuta una declaración inexistente «${r}».`)
    for (const r of cl.unlock.privateTo ?? []) need(charIds.has(r), `${cl.id}: privateTo apunta a un personaje inexistente «${r}».`)
  }
  for (const d of docs) {
    if (d.clueId) need(clueMap.has(d.clueId), `${d.id}: clueId «${d.clueId}» no existe.`)
    for (const msg of d.content.messages ?? []) {
      need(charIds.has(msg.fromCharacterId), `${d.id}: mensaje de un personaje inexistente «${msg.fromCharacterId}».`)
      if (msg.toCharacterId) need(charIds.has(msg.toCharacterId), `${d.id}: mensaje para un personaje inexistente «${msg.toCharacterId}».`)
    }
  }
  for (const o of objs) void o

  // ---------- 6. Coherencia de la historia ----------
  const at = (id, t) => {
    const s = chars.find((x) => x.id === id).dossier.schedule.find((x) => min(x.from) <= min(t) && min(t) < min(x.to))
    return s ? real(s) : null
  }
  for (const o of obs) {
    if (!charIds.has(o.aboutCharacterId) || !isTime(o.time)) continue
    const where = at(o.aboutCharacterId, o.time)
    if (where !== o.locationId) bad(`${o.id}: dice haber visto a ${o.aboutCharacterId} a las ${o.time} en «${o.locationId}», pero según su cronograma real estaba en «${where}».`)
  }
  for (const s of stmts) {
    for (const w of s.witnessIds ?? []) {
      const wch = chars.find((x) => x.id === w)
      if (!wch) continue
      const match = wch.dossier.schedule.some((ws) => real(ws) === real(s) && min(ws.from) < min(s.to) && min(ws.to) > min(s.from))
      if (!match) bad(`${s.id}: el testigo ${w} no estuvo realmente en «${real(s)}» en ese horario.`)
    }
  }

  // ---------- 7. Solución ----------
  need(charIds.has(sol.culpritId), `solution.culpritId «${sol.culpritId}» no es un personaje.`)
  need(clueMap.has(sol.keyClueId), `solution.keyClueId «${sol.keyClueId}» no es una pista.`)
  if (clueMap.get(sol.keyClueId)?.isRedHerring) bad('La prueba clave no puede ser una pista engañosa (red herring).')
  const vo = sol.verdictOptions
  need(vo.methods.some((x) => x.id === sol.method.id), 'El método correcto no está entre las opciones del veredicto.')
  need(vo.motives.some((x) => x.id === sol.motive.id), 'El móvil correcto no está entre las opciones del veredicto.')
  need(vo.keyClueIds.includes(sol.keyClueId), 'La prueba clave correcta no está entre las opciones del veredicto.')
  need(new Set(vo.methods.map((x) => x.id)).size === vo.methods.length && new Set(vo.motives.map((x) => x.id)).size === vo.motives.length, 'Hay opciones de método o móvil repetidas.')
  for (const id of vo.keyClueIds) need(clueMap.has(id), `keyClueIds ofrece una pista inexistente: «${id}».`)

  const lies = stmts.filter((s) => !s.isTrue)
  const solLies = new Set(sol.lies.map((l) => l.statementId))
  for (const s of lies) if (!solLies.has(s.id)) bad(`${s.id} es una mentira del cronograma pero no figura en solution.lies.`)
  for (const l of sol.lies) {
    const st = stmts.find((s) => s.id === l.statementId)
    if (!need(!!st, `solution.lies apunta a una declaración inexistente «${l.statementId}».`)) continue
    need(!st.isTrue, `${l.statementId} figura como mentira en solution.lies pero en el cronograma isTrue es true.`)
    need(st.owner === l.characterId, `${l.statementId}: solution.lies dice que miente «${l.characterId}» pero pertenece a «${st.owner}».`)
    need(isStr(l.whyTheyLied), `${l.statementId}: falta whyTheyLied (por qué mintió).`)
    for (const id of l.refutedByClueIds ?? []) need(clueMap.has(id), `${l.statementId}: refutedByClueIds menciona una pista inexistente «${id}».`)
  }
  for (const s of lies) {
    const refuters = clues.filter((cl) => !cl.isRedHerring && (cl.refutesStatementIds ?? []).includes(s.id))
    if (refuters.length === 0) bad(`${s.id}: la mentira no la refuta ninguna pista real (no red herring). Sin eso, los jugadores no pueden desenmascararla.`)
  }
  const rh = clues.filter((x) => x.isRedHerring).map((x) => x.id)
  const noted = new Set(sol.redHerringNotes.map((n) => n.clueId))
  for (const id of rh) if (!noted.has(id)) bad(`${id} es una pista engañosa pero no tiene explicación en redHerringNotes.`)
  for (const n of sol.redHerringNotes) if (!rh.includes(n.clueId)) bad(`redHerringNotes explica «${n.clueId}», que no es una pista engañosa.`)
  for (const step of sol.steps) for (const id of step.clueIds ?? []) need(clueMap.has(id), `Un paso de la revelación menciona la pista inexistente «${id}».`)

  const culprit = chars.find((x) => x.id === sol.culpritId)
  if (culprit) {
    const culpritLies = lies.filter((s) => s.owner === sol.culpritId)
    if (culpritLies.length === 0) warn('El culpable no tiene ninguna mentira en su cronograma: sería difícil de atrapar.')
    const cw0 = min(m.timeframe.crimeWindow.from)
    const cw1 = min(m.timeframe.crimeWindow.to)
    const covered = culprit.dossier.schedule
      .filter((s) => min(s.from) < cw1 && min(s.to) > cw0 && s.isTrue && (s.witnessIds ?? []).length > 0)
      .reduce((n, s) => n + Math.min(min(s.to), cw1) - Math.max(min(s.from), cw0), 0)
    if (covered > 5) warn(`El culpable tiene ${covered} min con testigos dentro de la ventana del crimen: podría tener una coartada válida.`)
  }

  // ---------- 8. Rondas y tablero ----------
  for (const cl of clues) {
    const r = rounds.find((x) => x.number === cl.unlock.round)
    const isGlobal = r.globalClueIds.includes(cl.id)
    const granted = (r.privateClueGrants ?? []).filter((g) => g.clueId === cl.id).map((g) => g.characterId)
    const priv = cl.unlock.privateTo ?? []
    if (priv.length === 0 && !isGlobal) bad(`${cl.id}: no figura en globalClueIds de la ronda ${r.number}.`)
    if (priv.length > 0 && (isGlobal || priv.slice().sort().join() !== granted.slice().sort().join())) bad(`${cl.id}: privateTo no coincide con privateClueGrants de la ronda ${r.number}.`)
  }
  for (const r of rounds) {
    for (const id of [...r.globalClueIds, ...(r.privateClueGrants ?? []).map((g) => g.clueId)]) {
      if (!clueMap.has(id)) bad(`La ronda ${r.number} menciona la pista inexistente «${id}».`)
      else if (clueMap.get(id).unlock.round !== r.number) bad(`${id}: está en la ronda ${r.number} pero declara otra ronda en unlock.round.`)
    }
  }
  const stClues = new Set(stages.flatMap((s) => s.clueIds))
  const stDocs = new Set(stages.flatMap((s) => s.documentIds))
  for (const id of stClues) need(clueMap.has(id), `El tablero menciona la pista inexistente «${id}».`)
  for (const id of stDocs) need(docIds.has(id), `El tablero menciona el documento inexistente «${id}».`)
  for (const cl of clues) if (!stClues.has(cl.id)) warn(`${cl.id}: no aparece en ninguna etapa del tablero, así que en Modo B nadie la ve.`)
  for (const d of docs) if (!stDocs.has(d.id)) warn(`${d.id}: no aparece en ninguna etapa del tablero (Modo B).`)
  if (new Set(stages.map((s) => s.order)).size !== stages.length) bad('Dos etapas del tablero tienen el mismo «order».')

  const summary = {
    title: m.title,
    players: { min: m.players.min, max: m.players.max },
    characters: chars.length,
    maxModeA: playerCap(c, 'A'),
    maxModeB: m.players.max,
    clues: clues.length,
    documents: docs.length,
    lies: lies.length,
    durationMin: m.durationMin,
  }
  return { errors, warnings, summary }
}

function fmt(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}


// ---------------------------------------------------------------------------
// «Partida libre»: formato flexible (robos, secretos, alianzas, fiestas de rol…)
// ---------------------------------------------------------------------------
const Q_TYPES = ['character', 'characters', 'choice']

export function validateFreeCase(c) {
  const errors = []
  const warnings = []
  const bad = (m) => errors.push(m)
  const warn = (m) => warnings.push(m)
  const need = (cond, m) => {
    if (!cond) bad(m)
    return !!cond
  }

  // Un caso libre ya normalizado por la app (trae su bloque «free»): solo se revisa lo básico.
  if (c.free) {
    const f = c.free
    need(isObj(f) && Array.isArray(f.stages) && Array.isArray(f.ballot), 'El caso libre está dañado (falta «free»).')
    need(Array.isArray(c.characters), 'El caso libre está dañado (faltan personajes).')
    if (errors.length) return { errors, warnings, summary: null }
    return { errors, warnings, summary: freeSummary(c, c.characters, f.stages, f.stages.flatMap((st) => st.drops)) }
  }

  need(isStr(c.id) && ID.test(c.id), 'El caso necesita un «id» en minúsculas, números y guion bajo (ej. mi_caso).')
  const m = c.meta
  if (need(isObj(m), '«meta» tiene que ser un objeto.')) {
    for (const k of ['title', 'intro']) need(isStr(m[k]), `meta.${k} es obligatorio (texto).`)
    if (m.tagline !== undefined) need(typeof m.tagline === 'string', 'meta.tagline tiene que ser texto.')
    if (m.genre !== undefined) need(typeof m.genre === 'string', 'meta.genre tiene que ser texto (ej. robo, asesinato, fiesta).')
    if (need(isObj(m.players), 'meta.players tiene que tener min y max.')) {
      const { min: pmin, max: pmax } = m.players
      if (need(Number.isInteger(pmin) && Number.isInteger(pmax) && pmin >= 2, 'meta.players.min y max tienen que ser enteros (mínimo 2).')) {
        need(pmin <= pmax, 'meta.players.min no puede ser mayor que max.')
        need(pmax <= ABSOLUTE_MAX_PLAYERS, `meta.players.max no puede superar ${ABSOLUTE_MAX_PLAYERS} jugadores.`)
      }
    }
  }
  if (errors.length) return { errors, warnings, summary: null }

  // personajes
  const chars = arr(c.characters)
  need(chars.length >= 2, 'Hacen falta al menos 2 personajes.')
  const charIds = new Set()
  const names = new Set()
  for (const ch of chars) {
    if (!need(isObj(ch) && isStr(ch.id) && ID.test(ch.id), `Hay un personaje sin «id» válido (minúsculas, números y guion bajo).`)) continue
    need(!charIds.has(ch.id), `El personaje «${ch.id}» está repetido.`)
    charIds.add(ch.id)
    for (const k of ['name', 'role', 'publicBio']) need(isStr(ch[k]), `${ch.id}: «${k}» es obligatorio (texto).`)
    if (ch.realName !== undefined) {
      need(isStr(ch.realName), `${ch.id}: realName tiene que ser texto.`)
      const key = String(ch.realName).trim().toLowerCase()
      if (names.has(key)) warn(`${ch.id}: el nombre real «${ch.realName}» se repite; la asignación automática solo va a usar el primero.`)
      names.add(key)
    }
    const secs = arr(ch.sections)
    if (need(secs.length >= 1, `${ch.id}: necesita al menos una sección en «sections» (ej. Tu secreto).`)) {
      secs.forEach((sec, i) => need(isObj(sec) && isStr(sec.title) && isStr(sec.text), `${ch.id}: la sección ${i + 1} necesita «title» y «text».`))
    }
    const objIds = new Set()
    for (const o of arr(ch.objectives)) {
      if (!need(isObj(o) && isStr(o.id) && ID.test(o.id), `${ch.id}: hay un objetivo sin «id» válido.`)) continue
      need(!objIds.has(o.id), `${ch.id}: el objetivo «${o.id}» está repetido.`)
      objIds.add(o.id)
      need(isStr(o.text), `${ch.id}/${o.id}: falta el «text» del objetivo.`)
      need(isNum(o.points) && o.points >= 0, `${ch.id}/${o.id}: «points» tiene que ser un número.`)
    }
  }
  if (isObj(m.players)) {
    need(chars.length >= m.players.min, `Hay ${chars.length} personajes pero el mínimo de jugadores es ${m.players.min}: cada jugador necesita su propio personaje.`)
    if (chars.length < m.players.max) warn(`meta.players.max es ${m.players.max} pero hay ${chars.length} personajes: solo podrán jugar ${chars.length}.`)
  }

  // grupos secretos
  const groups = arr(c.groups)
  const groupIds = new Set()
  for (const g of groups) {
    if (!need(isObj(g) && isStr(g.id) && ID.test(g.id), 'Hay un grupo sin «id» válido.')) continue
    need(!groupIds.has(g.id), `El grupo «${g.id}» está repetido.`)
    groupIds.add(g.id)
    need(isStr(g.name), `${g.id}: falta el «name» del grupo.`)
    need(isStr(g.text), `${g.id}: falta el «text» (lo que saben en común).`)
    const members = arr(g.memberIds)
    need(members.length >= 2, `${g.id}: un grupo necesita al menos 2 integrantes en «memberIds».`)
    for (const id of members) need(charIds.has(id), `${g.id}: el integrante «${id}» no es un personaje.`)
  }

  // etapas y pistas con horario
  const stages = arr(c.stages)
  need(stages.length >= 1, 'Hace falta al menos una etapa en «stages».')
  const stageIds = new Set()
  const dropIds = new Set()
  for (const st of stages) {
    if (!need(isObj(st) && isStr(st.id) && ID.test(st.id), 'Hay una etapa sin «id» válido.')) continue
    need(!stageIds.has(st.id), `La etapa «${st.id}» está repetida.`)
    stageIds.add(st.id)
    need(isStr(st.title), `${st.id}: falta el «title».`)
    need(isNum(st.durationMin) && st.durationMin > 0, `${st.id}: «durationMin» tiene que ser un número de minutos mayor que 0.`)
    for (const d of arr(st.drops)) {
      if (!need(isObj(d) && isStr(d.id) && ID.test(d.id), `${st.id}: hay una pista sin «id» válido.`)) continue
      need(!dropIds.has(d.id), `La pista «${d.id}» está repetida (los ids son únicos en todo el caso).`)
      dropIds.add(d.id)
      need(isStr(d.title) && isStr(d.text), `${d.id}: necesita «title» y «text».`)
      need(isNum(d.atMin) && d.atMin >= 0, `${d.id}: «atMin» tiene que ser un número de minutos (0 = al empezar la etapa).`)
      if (isNum(d.atMin) && isNum(st.durationMin) && d.atMin > st.durationMin) warn(`${d.id}: sale en el minuto ${d.atMin} pero la etapa dura ${st.durationMin}: solo aparece si el anfitrión extiende el tiempo.`)
      if (d.to !== undefined && d.to !== 'all') {
        if (need(Array.isArray(d.to) && d.to.length > 0, `${d.id}: «to» tiene que ser "all" o una lista de personajes.`)) {
          for (const id of d.to) need(charIds.has(id), `${d.id}: «to» menciona el personaje inexistente «${id}».`)
        }
      }
    }
  }

  // objetivos con corrección automática: se revisan cuando ya se conocen las preguntas
  const ballot = arr(c.ballot)
  need(ballot.length >= 1, 'Hace falta al menos una pregunta en «ballot» (la papeleta final).')
  const qIds = new Set()
  const answers = isObj(c.answers) ? c.answers : {}
  need(isObj(c.answers), 'Falta «answers» (las respuestas correctas de la papeleta).')
  for (const q of ballot) {
    if (!need(isObj(q) && isStr(q.id) && ID.test(q.id), 'Hay una pregunta sin «id» válido.')) continue
    need(!qIds.has(q.id), `La pregunta «${q.id}» está repetida.`)
    qIds.add(q.id)
    need(isStr(q.text), `${q.id}: falta el «text» de la pregunta.`)
    need(Q_TYPES.includes(q.type), `${q.id}: «type» tiene que ser ${Q_TYPES.join(', ')}.`)
    need(isNum(q.points) && q.points >= 0, `${q.id}: «points» tiene que ser un número.`)
    const ans = answers[q.id]
    if (!need(Array.isArray(ans) && ans.length > 0, `${q.id}: falta su respuesta correcta en «answers».`)) continue
    if (q.type === 'character') {
      need(ans.length === 1, `${q.id}: «character» tiene una sola respuesta correcta.`)
      for (const id of ans) need(charIds.has(id), `${q.id}: la respuesta «${id}» no es un personaje.`)
    } else if (q.type === 'characters') {
      need(Number.isInteger(q.count) && q.count >= 2 && q.count <= chars.length, `${q.id}: «count» (cuántos personajes se eligen) tiene que ser un entero entre 2 y ${chars.length}.`)
      need(ans.length === q.count, `${q.id}: «answers» tiene ${ans.length} respuestas pero «count» es ${q.count}.`)
      for (const id of ans) need(charIds.has(id), `${q.id}: la respuesta «${id}» no es un personaje.`)
    } else if (q.type === 'choice') {
      const opts = arr(q.options)
      if (need(opts.length >= 2 && opts.every((o) => isObj(o) && isStr(o.id) && isStr(o.label)), `${q.id}: «options» necesita al menos 2 opciones con «id» y «label».`)) {
        const optIds = new Set(opts.map((o) => o.id))
        need(optIds.size === opts.length, `${q.id}: hay opciones con el mismo «id».`)
        need(ans.length === 1, `${q.id}: «choice» tiene una sola respuesta correcta.`)
        for (const id of ans) need(optIds.has(id), `${q.id}: la respuesta «${id}» no está entre las opciones.`)
      }
    }
  }
  for (const id of Object.keys(answers)) if (!qIds.has(id)) warn(`«answers» tiene la pregunta «${id}», que no existe en «ballot».`)
  for (const ch of chars) {
    for (const o of arr(ch.objectives)) {
      if (!o.autoCheck) continue
      const ac = o.autoCheck
      need(isObj(ac) && qIds.has(ac.questionId), `${ch.id}/${o.id}: autoCheck.questionId no es una pregunta de la papeleta.`)
      need(isObj(ac) && ['nobody_correct', 'anyone_correct'].includes(ac.rule), `${ch.id}/${o.id}: autoCheck.rule tiene que ser nobody_correct o anyone_correct.`)
      if (isObj(ac) && ac.excludeOwnGroup && !groups.some((g) => arr(g.memberIds).includes(ch.id))) warn(`${ch.id}/${o.id}: usa excludeOwnGroup pero ${ch.id} no está en ningún grupo.`)
    }
  }
  if (isObj(c.reveal)) need(isStr(c.reveal.text), 'reveal.text es obligatorio (la explicación final).')
  else bad('Falta «reveal» (title y text con la explicación final).')

  const drops = stages.flatMap((st) => arr(st.drops))
  return { errors, warnings, summary: errors.length ? null : freeSummary(c, chars, stages, drops) }
}

function freeSummary(c, chars, stages, drops) {
  const m = c.meta
  return {
    title: m.title,
    players: { min: m.players.min, max: m.players.max },
    characters: chars.length,
    maxModeA: playerCap(c, 'A'),
    maxModeB: playerCap(c, 'A'),
    clues: drops.length,
    documents: 0,
    lies: 0,
    durationMin: stages.reduce((n, st) => n + (st.durationMin || 0), 0),
  }
}
