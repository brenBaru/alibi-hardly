import { emptyDraft, uid } from './builder'
import type { DChar, DDrop, DQuestion, DStage, Draft } from './builder'

/** Plantillas de arranque del asistente «Armar mi caso»: ya son jugables y se editan a gusto. */
export interface BuilderTemplate {
  key: 'blank' | 'robo' | 'asesinato' | 'fiesta'
  emoji: string
  title: string
  desc: string
  make: () => Draft
}

const pj = (name: string, role: string, emoji: string, bio: string, quien: string, sabes: string, secreto: string): DChar => ({
  id: uid(name.split(' ')[0]!.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') || 'pj'),
  name,
  realName: '',
  role,
  emoji,
  image: '',
  publicBio: bio,
  sections: [
    { title: 'Quién sos', text: quien },
    { title: 'Lo que sabés', text: sabes },
    { title: 'Tu secreto', text: secreto },
  ],
  objectives: [],
})

const drop = (atMin: number, title: string, text: string, to: DDrop['to'] = 'all'): DDrop => ({ id: uid('pista'), atMin, title, text, to })
const stage = (title: string, briefing: string, durationMin: number, prompts: string[], drops: DDrop[]): DStage => ({
  id: uid('etapa'),
  title,
  briefing,
  durationMin,
  prompts: prompts.join('\n'),
  drops,
})
const q = (text: string, type: DQuestion['type'], points: number, answer: string[], extra: Partial<DQuestion> = {}): DQuestion => ({
  id: uid('q'),
  text,
  type,
  points,
  count: 2,
  options: [],
  answer,
  ...extra,
})

function robo(): Draft {
  const d = emptyDraft()
  const [a, b, c, e] = [
    pj('Valeria Montes', 'Dueña de la galería', '🖼️', 'Elegante y desconfiada. La muestra de esta noche es su gran apuesta.', 'Sos la dueña de la galería. Esta noche presentás «El Ojo de Jade», la pieza más valiosa que tuviste jamás.', 'Solo vos y el curador conocen la combinación de la vitrina.', 'La galería está al borde de la quiebra y el Ojo de Jade está asegurado por mucho más de lo que vale. No querés que nadie lo sepa.'),
    pj('Ignacio Paz', 'Curador', '🔍', 'Meticuloso y callado. Conoce cada pieza de memoria.', 'Sos el curador. Armaste la muestra y sabés dónde está cada cosa.', 'Viste a alguien rondando la sala de depósito antes de la apertura.', 'Planeaste el robo con el mozo: apagarán las luces diez segundos y vos te quedás con la joya.'),
    pj('Bruno Salas', 'Mozo del catering', '🍸', 'Simpático y servicial. Circula entre todos con la bandeja.', 'Sos el mozo contratado para la noche. Nadie te presta atención, y eso te conviene.', 'Escuchaste a la dueña discutir por teléfono sobre el seguro.', 'Sos cómplice de Ignacio. Tu parte es cortar la luz general a la hora acordada.'),
    pj('Camila Roldán', 'Coleccionista', '💎', 'Ostentosa y curiosa. Llegó con muchas ganas de comprar.', 'Sos una coleccionista rica. Venís a quedarte con una pieza esta noche.', 'Notaste que la vitrina del Ojo de Jade estaba abierta antes de que apagaran las luces.', 'Querías comprar el Ojo de Jade en secreto y la dueña te dijo que no estaba en venta.'),
  ]
  d.title = 'El robo en la galería'
  d.genre = 'robo'
  d.tagline = 'Se apagan las luces. Cuando vuelven, la vitrina está vacía.'
  d.setting = 'Inauguración de una muestra en una galería de arte'
  d.intro = 'Es la noche de apertura de la muestra «Joyas del Oriente». Hay copas, música suave y una pieza estrella: el Ojo de Jade. De repente se corta la luz. Cuando vuelve, la vitrina está vacía.'
  d.minPlayers = 4
  d.characters = [a, b, c, e]
  d.groups = [{ id: uid('grupo'), name: 'El plan', memberIds: [b.id, c.id], text: 'Ignacio y Bruno planearon el robo: a las 22:00 Bruno corta la luz general; durante diez segundos Ignacio saca la joya y la esconde. Nadie más sabe del plan.' }]
  d.stages = [
    stage('La apertura', 'La gente recorre la muestra. Conversen y averigüen quién es quién.', 10, ['Presentate con tu personaje.', 'Preguntale a alguien qué piensa de la pieza estrella.'], [
      drop(0, 'El programa de la noche', 'Recepción a las 21:00. A las 22:00, brindis frente al Ojo de Jade.'),
      drop(6, 'Cortes de luz anteriores', 'La galería sufrió dos cortes de luz el mes pasado. Nadie arregló el tablero.', 'all'),
    ]),
    stage('Se hizo la oscuridad', 'La vitrina está vacía. Cada uno cuenta qué vio y sospecha de los demás.', 12, ['¿Dónde estabas cuando se cortó la luz?', '¿Quién tenía motivos?'], [
      drop(0, 'La vitrina', 'La vitrina no está forzada: alguien la abrió con la combinación.'),
      drop(5, 'La nota del seguro', 'En el escritorio hay una póliza con un monto mucho mayor que el valor de la joya.'),
    ]),
  ]
  d.ballot = [
    q('¿Quién se llevó el Ojo de Jade?', 'character', 30, [b.id]),
    q('¿Quién fue su cómplice?', 'character', 20, [c.id]),
  ]
  d.revealTitle = 'La verdad de la galería'
  d.revealText = 'Ignacio, el curador, planeó el robo con Bruno, el mozo. Bruno cortó la luz y Ignacio escondió el Ojo de Jade. La dueña, por su parte, necesitaba el seguro.'
  return d
}

function asesinato(): Draft {
  const d = emptyDraft()
  const chars = [
    pj('Teodoro Linares', 'Hermano del difunto', '🎩', 'Sereno y calculador. Siempre vivió a la sombra de su hermano.', 'Sos el hermano menor de Augusto. Heredás un 20%.', 'Viste a Augusto discutir con alguien en el estudio a las 22:30.', 'Tenés deudas de juego y necesitabas la herencia. Pero no lo mataste.'),
    pj('Beatriz Ferro', 'Secretaria', '📎', 'Eficiente y reservada. Maneja la agenda de la casa.', 'Sos la secretaria personal de Augusto desde hace 12 años.', 'Augusto planeaba cambiar el testamento mañana a la mañana.', 'Augusto te iba a despedir. Fuiste la última en verlo con vida.'),
    pj('Dr. Emilio Rey', 'Médico de la familia', '🩺', 'Amable y paciente. Conoce los secretos de todos.', 'Sos el médico de la familia y amigo de Augusto.', 'Augusto se sentía mal desde hacía semanas; algo no cuadraba.', 'Le recetaste de más. Fue un error, pero lo ocultás. No lo mataste a propósito.'),
    pj('Lucía Armand', 'Sobrina', '🌹', 'Ingeniosa y encantadora. La preferida del tío.', 'Sos la sobrina favorita de Augusto.', 'Augusto te contó que alguien de la mesa lo estaba chantajeando.', 'Vos lo matás: envenenaste su copa porque iba a dejarte sin nada.'),
  ]
  d.title = 'Cena con final trágico'
  d.genre = 'asesinato'
  d.tagline = 'El anfitrión no llegó al postre.'
  d.setting = 'Una cena familiar en la casona de Augusto Linares'
  d.intro = 'Augusto Linares reunió a su familia y a su círculo íntimo para anunciar un cambio importante. Antes del postre, lo encuentran muerto en el estudio. Alguien de la mesa lo hizo.'
  d.minPlayers = 4
  d.characters = chars
  d.stages = [
    stage('La cena', 'Todos están sentados. Conversen sobre la relación de cada uno con Augusto.', 10, ['¿Qué esperabas de esta cena?', '¿Con quién habló Augusto antes?'], [
      drop(0, 'El menú', 'Entrada, plato principal y postre. Augusto sirvió el vino él mismo.'),
      drop(5, 'La copa', 'La copa de Augusto tiene un residuo extraño en el fondo.', 'all'),
    ]),
    stage('El estudio', 'Augusto está muerto. Interroguen a los demás.', 12, ['¿Dónde estabas a las 22:30?', '¿Quién tenía motivos?'], [
      drop(0, 'El cuerpo', 'No hay golpes ni forcejeo. Murió envenenado.'),
      drop(6, 'El testamento', 'Augusto iba a firmar un testamento nuevo. El borrador deja a Lucía fuera.'),
    ]),
  ]
  const opts = [uid('op'), uid('op'), uid('op')]
  d.ballot = [
    q('¿Quién mató a Augusto?', 'character', 30, [chars[3]!.id]),
    q('¿Por qué lo hizo?', 'choice', 20, [opts[0]!], {
      options: [
        { id: opts[0]!, label: 'Para quedarse con la herencia' },
        { id: opts[1]!, label: 'Venganza personal' },
        { id: opts[2]!, label: 'Para callar un secreto' },
      ],
    }),
  ]
  d.revealTitle = 'Lo que pasó'
  d.revealText = 'Lucía envenenó la copa de su tío al enterarse de que la dejaba fuera del testamento. Los demás ocultaban secretos propios, pero ninguno lo mató.'
  return d
}

function fiesta(): Draft {
  const d = emptyDraft()
  const chars = [
    pj('Marina', 'La cumpleañera', '🎂', 'Alegre y generosa. Cumple 40 y quiere una noche inolvidable.', 'Sos la cumpleañera. Esperás una fiesta sorpresa y no sabés cuánto se preparó.', 'Notaste que varios se llevan mejor de lo que dicen.', 'Hace una semana empezaste a sospechar de la sorpresa y fingís que no sabés nada.'),
    pj('Joaquín', 'El mejor amigo', '🎸', 'Chistoso y leal. Conoce a Marina desde chicos.', 'Sos el mejor amigo de Marina. Organizaste la sorpresa.', 'Sabés dónde está escondido el regalo grande.', 'Estás enamorado de Sofía en secreto y esta noche pensás decírselo.'),
    pj('Sofía', 'La vecina', '🌻', 'Dulce y observadora. Se mudó hace poco.', 'Sos la nueva vecina. Te invitaron a último momento.', 'Escuchaste a Joaquín practicando un discurso.', 'Estás enamorada de Joaquín y no te animás a decírselo.'),
    pj('Tomás', 'El ex', '🧳', 'Educado e incómodo. No debería estar acá, pero vino.', 'Sos el ex de Marina. Te invitó Joaquín.', 'Marina evitó mirarte toda la noche.', 'Venís a pedirle perdón y a devolverle algo que le debés hace años.'),
  ]
  d.title = 'Fiesta de secretos'
  d.genre = 'fiesta'
  d.tagline = 'Cuatro invitados, cuatro secretos y una sola noche.'
  d.setting = 'La fiesta de cumpleaños de Marina'
  d.intro = 'Marina cumple 40 años. Hay música, tragos y gente que no se ve hace tiempo. Cada invitado llegó con algo guardado. Esta noche, algunos secretos van a salir a la luz.'
  d.minPlayers = 4
  d.characters = chars
  d.groups = [{ id: uid('grupo'), name: 'Lo que todavía no se dicen', memberIds: [chars[1]!.id, chars[2]!.id], text: 'Joaquín y Sofía se gustan, pero ninguno lo sabe del otro. Los dos pueden acercarse si alguien da el primer paso.' }]
  d.stages = [
    stage('Llegada', 'Todos se saludan y se ponen al día.', 10, ['Contá qué hacés con tu vida.', 'Preguntale algo incómodo a alguien.'], [
      drop(0, 'El regalo escondido', 'Alguien escondió el regalo más grande de la noche en el balcón.'),
      drop(5, 'La tarjeta firmada', 'Hay una tarjeta de cumpleaños con una firma que nadie reconoce.', 'all'),
    ]),
    stage('Brindis', 'Se acerca la medianoche. Es la hora de los discursos.', 10, ['¿Qué vas a decir en tu brindis?', '¿A quién le querés hablar antes de que termine la noche?'], [
      drop(0, 'La medianoche', 'Cuando suenen las doce, cada uno puede soltar un secreto.'),
    ]),
  ]
  d.ballot = [
    q('¿Quiénes se gustan en secreto?', 'characters', 30, [chars[1]!.id, chars[2]!.id], { count: 2 }),
    q('¿Quién organizó la sorpresa?', 'character', 20, [chars[1]!.id]),
  ]
  d.revealTitle = 'Los secretos de la noche'
  d.revealText = 'Joaquín organizó la sorpresa y estaba enamorado de Sofía, que sentía lo mismo. Tomás vino a pedir perdón y Marina ya lo sabía todo.'
  return d
}

export const BUILDER_TEMPLATES: BuilderTemplate[] = [
  { key: 'blank', emoji: '📄', title: 'En blanco', desc: 'Empezás de cero, con dos personajes vacíos.', make: emptyDraft },
  { key: 'robo', emoji: '💎', title: 'Robo', desc: 'Una joya desaparece. Dos cómplices y un grupo secreto.', make: robo },
  { key: 'asesinato', emoji: '🔪', title: 'Asesinato', desc: 'Cena con un muerto. Cuatro sospechosos y un móvil a elegir.', make: asesinato },
  { key: 'fiesta', emoji: '🎉', title: 'Fiesta de secretos', desc: 'Sin delito: amores ocultos, secretos y un brindis.', make: fiesta },
]
