// Genera un caso de ejemplo MINIMO y válido con la cantidad de personajes que quieras.
// Sirve como punto de partida para editar a mano o para entender el formato.
// Uso: npm run caso:ejemplo -- 12 cases-src/mi-caso.json
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { validateCase } from '../src/core/validateCase.js'

const NAMES = ['Ana', 'Bruno', 'Cami', 'Dani', 'Eli', 'Fran', 'Gabi', 'Hugo', 'Iara', 'Juan', 'Kari', 'Lucho', 'Mora', 'Nico', 'Olga', 'Pablo', 'Quimey', 'Rocío', 'Santi', 'Tati', 'Uma', 'Vale', 'Wal', 'Xime', 'Yami', 'Zoe']
const EMOJIS = ['🕵️', '👩‍🍳', '🧑‍🎤', '👨‍🔧', '👵', '🧔', '👩‍🏫', '🧑‍🚀', '👨‍⚕️', '🧑‍🎨', '👩‍💼', '🧑‍🌾']
const COLORS = ['#c2302b', '#1f4e9c', '#2f7d5a', '#8a5a00', '#6b3fa0', '#0e7490']

export function crearCasoEjemplo(n = 8, id = 'caso_ejemplo') {
  if (n < 4 || n > 26) throw new Error('La cantidad de personajes tiene que estar entre 4 y 26.')
  const ids = Array.from({ length: n }, (_, i) => `p${i + 1}`)
  const culprit = ids[0]
  const characters = ids.map((pid, i) => {
    const other = ids[(i + 1) % n] === culprit ? ids[(i + 2) % n] : ids[(i + 1) % n]
    const wit1 = ids[(i + 1) % n] // en 20:00-21:00 todos estuvieron en la sala
    const schedule = [
      { id: `${pid}_a`, from: '20:00', to: '21:00', locationId: 'sala', claimedActivity: 'Charlando con los demás en la sala.', isTrue: true, witnessIds: [wit1 === pid ? ids[(i + 2) % n] : wit1] },
      pid === culprit
        ? { id: `${pid}_b`, from: '21:00', to: '22:00', locationId: 'sala', claimedActivity: 'Sigo en la sala, sin moverme.', isTrue: false, trueActivity: 'Fui al estudio a buscar algo que no debía.', trueLocationId: 'estudio' }
        : { id: `${pid}_b`, from: '21:00', to: '22:00', locationId: 'sala', claimedActivity: 'En la sala, tomando algo.', isTrue: true, witnessIds: [other] },
    ]
    return {
      id: pid,
      name: NAMES[i],
      role: pid === culprit ? 'Invitado' : 'Invitada o invitado',
      avatar: { emoji: EMOJIS[i % EMOJIS.length], color: COLORS[i % COLORS.length] },
      publicBio: `${NAMES[i]} llegó a la reunión a las 20:00.`,
      dossier: {
        secretIdentity: `${NAMES[i]} guarda un secreto chico que prefiere que no se sepa.`,
        schedule,
        observations: i === 1 ? [{ id: 'obs_1', time: '20:30', aboutCharacterId: culprit, locationId: 'sala', text: `Vi a ${NAMES[0]} en la sala a las 20:30.` }] : [],
        objectives: [
          { id: `${pid}_o1`, type: 'social', text: 'Charlá con al menos tres personas distintas.', points: 3 },
          { id: `${pid}_o2`, type: 'discovery', text: 'Descubrí a qué hora llegó cada invitado.', points: 3 },
        ],
      },
    }
  })
  const lieId = `${culprit}_b`
  const c = {
    schemaVersion: '1.0.0',
    id,
    meta: {
      title: 'Caso de ejemplo',
      tagline: 'Un caso mínimo para entender el formato.',
      setting: 'Una casa, una noche de reunión.',
      intro: 'Entre las 21:00 y las 21:20 pasó algo en el estudio. Todos dicen haber estado en la sala. Uno miente.',
      language: 'es-AR',
      players: { min: 4, max: n },
      durationMin: 45,
      difficulty: 'easy',
      timeframe: { start: '20:00', end: '22:00', crimeWindow: { from: '21:00', to: '21:20' } },
    },
    locations: [
      { id: 'sala', name: 'Sala', icon: '🛋️' },
      { id: 'cocina', name: 'Cocina', icon: '🍳' },
      { id: 'estudio', name: 'Estudio', icon: '📚' },
    ],
    characters,
    clues: [
      { id: 'cl_camara', title: 'Imagen de la cámara del pasillo', type: 'digital', text: `La cámara del pasillo muestra a ${NAMES[0]} entrando al estudio a las 21:02.`, isRedHerring: false, refutesStatementIds: [lieId], supportsFacts: ['culprit'], relatedCharacterIds: [culprit], locationId: 'estudio', unlock: { round: 1 } },
      { id: 'cl_llave', title: 'Llave fuera de lugar', type: 'physical', text: 'La llave del estudio apareció sobre la mesa de la sala.', isRedHerring: false, supportsFacts: ['method'], unlock: { round: 2 } },
      { id: 'cl_ticket', title: 'Ticket de la cocina', type: 'document', text: 'Un ticket viejo de la cocina, sin relación con la noche.', isRedHerring: true, unlock: { round: 3 } },
    ],
    documents: [{ id: 'doc_nota', kind: 'note', title: 'Nota arrugada', clueId: 'cl_llave', content: { text: 'No se lo cuentes a nadie. Nos vemos en el estudio después de las nueve.' } }],
    rounds: [
      { number: 1, key: 'alibis', title: 'Coartadas', durationMin: 15, hostScript: 'Pidan a cada uno que cuente dónde estuvo entre las 20:00 y las 22:00.', globalClueIds: ['cl_camara'], prompts: ['¿Dónde estabas a las 21:00?', '¿Quién puede confirmarlo?'], allowedActions: ['notebook', 'share_clue'] },
      { number: 2, key: 'new_evidence', title: 'Nueva evidencia', durationMin: 15, hostScript: 'Aparece nueva evidencia. Ahora se puede sellar «Miente».', globalClueIds: ['cl_llave'], prompts: ['¿Qué contradice lo que te dijeron?'], allowedActions: ['notebook', 'stamp_liar', 'share_clue', 'private_chat_irl'] },
      { number: 3, key: 'final_accusation', title: 'Acusación final', durationMin: 10, hostScript: 'Cada uno elige culpable, método, móvil y prueba clave.', globalClueIds: ['cl_ticket'], prompts: ['¿Quién fue y cómo lo sabés?'], allowedActions: ['notebook', 'stamp_liar', 'final_verdict'] },
    ],
    board: {
      stages: [
        { id: 'st1', order: 1, title: 'La reunión', clueIds: ['cl_camara'], documentIds: [] },
        { id: 'st2', order: 2, title: 'Lo que apareció', clueIds: ['cl_llave'], documentIds: ['doc_nota'] },
        { id: 'st3', order: 3, title: 'El cierre', clueIds: ['cl_ticket'], documentIds: [] },
      ],
    },
    solution: {
      culpritId: culprit,
      method: { id: 'm_llave', label: 'Usó la llave del estudio' },
      motive: { id: 'mo_secreto', label: 'Ocultar un secreto' },
      keyClueId: 'cl_camara',
      verdictOptions: {
        methods: [{ id: 'm_llave', label: 'Usó la llave del estudio' }, { id: 'm_ventana', label: 'Entró por la ventana' }],
        motives: [{ id: 'mo_secreto', label: 'Ocultar un secreto' }, { id: 'mo_plata', label: 'Dinero' }],
        keyClueIds: ['cl_camara', 'cl_llave', 'cl_ticket'],
      },
      steps: [
        { order: 1, text: `${NAMES[0]} dijo que estuvo en la sala, pero la cámara lo muestra entrando al estudio.`, clueIds: ['cl_camara'] },
        { order: 2, text: 'La llave del estudio apareció en la sala: alguien la usó.', clueIds: ['cl_llave'] },
      ],
      lies: [{ characterId: culprit, statementId: lieId, whyTheyLied: 'Quería que nadie supiera que fue al estudio.', refutedByClueIds: ['cl_camara'] }],
      redHerringNotes: [{ clueId: 'cl_ticket', explanation: 'Es un ticket viejo; no tiene relación con lo ocurrido.' }],
      scoring: { culprit: 10, method: 5, motive: 5, keyClue: 5, correctLiarStamp: 3, wrongLiarStamp: -2 },
    },
  }
  return c
}

// Uso desde la terminal
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = Number(process.argv[2] ?? 8)
  const out = process.argv[3] ?? `cases-src/caso-ejemplo-${n}.json`
  const c = crearCasoEjemplo(n, `caso_ejemplo_${n}`)
  const { errors } = validateCase(c)
  if (errors.length) {
    console.log('❌ El generador produjo un caso inválido:\n' + errors.join('\n'))
    process.exit(1)
  }
  writeFileSync(out, JSON.stringify(c, null, 2) + '\n', 'utf8')
  console.log(`✅ Caso de ejemplo con ${n} personajes guardado en ${out}`)
}
