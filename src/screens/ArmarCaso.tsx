import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Btn, Card, Label, Page } from '../components/ui'
import { deleteDraft, listDrafts, saveDraft } from '../core/borradores'
import { emptyChar, emptyDrop, emptyGroup, emptyObjective, emptyOption, emptyQuestion, emptyStage, reviewDraft, stepName, totalMinutes, uid } from '../core/builder'
import type { DChar, DQuestion, DStage, Draft, ObjType, QType } from '../core/builder'
import { BUILDER_TEMPLATES } from '../core/builderTemplates'
import { MAX_CASE_BYTES, saveCustomCase } from '../core/customCases'
import { normalizeFree } from '../core/freeCase'

type Setter = (fn: (d: Draft) => void) => void

const STEPS = ['Historia', 'Personajes', 'Fichas', 'Grupos', 'Etapas', 'Papeleta', 'Revisión']
const GENRES = ['robo', 'asesinato', 'misterio', 'fiesta']
const EMOJIS = ['🎭', '🕵️', '👑', '🎩', '🌹', '🍸', '🎸', '💎', '🩺', '📎', '🧳', '🌻', '🔍', '🧪', '🎂', '🦊']
const OBJ_TYPES: { v: ObjType; l: string }[] = [
  { v: 'social', l: 'Social' },
  { v: 'deception', l: 'Engaño' },
  { v: 'negotiation', l: 'Negociación' },
  { v: 'discovery', l: 'Descubrimiento' },
]
const Q_TYPES: { v: QType; l: string }[] = [
  { v: 'character', l: 'Elegir un personaje' },
  { v: 'characters', l: 'Elegir varios personajes' },
  { v: 'choice', l: 'Elegir una opción' },
]

const toggle = (list: string[], id: string): string[] => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
const nameOf = (c: DChar, i: number) => c.name.trim() || `Personaje ${i + 1}`

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block font-mono text-[11px] font-semibold uppercase tracking-widest text-tinta/70 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-tinta/65 mt-1.5">{hint}</span>}
    </label>
  )
}

function Txt({ label, value, onChange, placeholder, hint, rows = 1 }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; rows?: number }) {
  return (
    <Field label={label} hint={hint}>
      {rows > 1 ? (
        <textarea className="field" style={{ minHeight: `${rows * 1.55 + 1.4}rem` }} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="field" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  )
}

function Num({ label, value, onChange, min = 0, hint }: { label: string; value: number; onChange: (v: number) => void; min?: number; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <input className="field" type="number" inputMode="numeric" min={min} value={Number.isFinite(value) ? value : ''} onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))} />
    </Field>
  )
}

function Pick({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`chip-btn ${on ? 'bg-tinta text-papel' : 'bg-papel text-tinta'}`}>
      {children}
    </button>
  )
}

function Mini({ onClick, children, danger = false }: { onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`chip-btn ${danger ? 'text-sello' : 'text-tinta'} bg-papel`} style={{ minHeight: 34 }}>
      {children}
    </button>
  )
}

function Help({ children }: { children: ReactNode }) {
  return <p className="text-sm text-tinta/75 leading-relaxed mb-4">{children}</p>
}

/* ───────────────────────── Paso 1: la historia ───────────────────────── */
function StepHistoria({ d, set }: { d: Draft; set: Setter }) {
  const custom = !GENRES.includes(d.genre)
  return (
    <div className="space-y-4">
      <Help>Contá de qué va el juego. Lo que escribas en la introducción lo leen todos al empezar.</Help>
      <Txt label="Título del caso" value={d.title} placeholder="Ej.: El robo en la galería" onChange={(v) => set((x) => void (x.title = v))} />
      <Field label="Tipo de juego">
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <Pick key={g} on={d.genre === g} onClick={() => set((x) => void (x.genre = g))}>
              {g}
            </Pick>
          ))}
          <Pick on={custom} onClick={() => set((x) => void (x.genre = custom ? 'misterio' : 'otro'))}>
            otro
          </Pick>
        </div>
        {custom && <input className="field mt-2" value={d.genre} placeholder="Ej.: reencuentro, espionaje…" onChange={(e) => set((x) => void (x.genre = e.target.value))} />}
      </Field>
      <Txt label="Frase gancho (opcional)" value={d.tagline} placeholder="Ej.: Se apagan las luces. Cuando vuelven, la vitrina está vacía." onChange={(v) => set((x) => void (x.tagline = v))} />
      <Txt label="Lugar y ocasión (opcional)" value={d.setting} placeholder="Ej.: Inauguración de una muestra en una galería" onChange={(v) => set((x) => void (x.setting = v))} />
      <Txt label="Introducción" rows={5} value={d.intro} placeholder="Qué está pasando esta noche y por qué están todos juntos." onChange={(v) => set((x) => void (x.intro = v))} />
      <Num
        label="Mínimo de jugadores"
        min={2}
        value={d.minPlayers}
        onChange={(v) => set((x) => void (x.minPlayers = v))}
        hint={`El máximo es la cantidad de personajes (ahora ${d.characters.length}): cada jugador necesita el suyo.`}
      />
    </div>
  )
}

/* ───────────────────────── Paso 2: personajes ───────────────────────── */
function removeCharacter(x: Draft, id: string) {
  x.characters = x.characters.filter((c) => c.id !== id)
  x.groups.forEach((g) => (g.memberIds = g.memberIds.filter((m) => m !== id)))
  x.stages.forEach((s) =>
    s.drops.forEach((p) => {
      if (p.to !== 'all') {
        p.to = p.to.filter((m) => m !== id)
        if (p.to.length === 0) p.to = 'all'
      }
    }),
  )
  x.ballot.forEach((q) => (q.answer = q.answer.filter((a) => a !== id)))
}

function StepPersonajes({ d, set }: { d: Draft; set: Setter }) {
  return (
    <div className="space-y-4">
      <Help>Un personaje por jugador, anfitrión incluido. Si ponés el nombre real, cuando esa persona entre a la sala con ese nombre se le asigna sola.</Help>
      {d.characters.map((c, i) => (
        <Card key={c.id} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-editorial text-lg font-extrabold">
              {c.emoji} {nameOf(c, i)}
            </p>
            <div className="flex gap-2">
              <Mini
                onClick={() =>
                  set((x) => {
                    const copy: DChar = { ...structuredClone(c), id: uid('pj'), name: c.name ? `${c.name} (copia)` : '', realName: '' }
                    copy.objectives.forEach((o) => (o.id = uid('obj')))
                    x.characters.splice(i + 1, 0, copy)
                  })
                }
              >
                Duplicar
              </Mini>
              <Mini danger onClick={() => d.characters.length > 2 && set((x) => removeCharacter(x, c.id))}>
                Quitar
              </Mini>
            </div>
          </div>
          <Txt label="Nombre del personaje" value={c.name} placeholder="Ej.: Valeria Montes" onChange={(v) => set((x) => void (x.characters[i]!.name = v))} />
          <Txt label="Rol" value={c.role} placeholder="Ej.: Dueña de la galería" onChange={(v) => set((x) => void (x.characters[i]!.role = v))} />
          <Txt label="Presentación (la ve todo el mundo)" rows={2} value={c.publicBio} placeholder="Cómo lo ven los demás en una frase o dos." onChange={(v) => set((x) => void (x.characters[i]!.publicBio = v))} />
          <Txt label="Nombre real del invitado (opcional)" value={c.realName} placeholder="Ej.: Brenda" hint="Se compara sin tildes ni mayúsculas." onChange={(v) => set((x) => void (x.characters[i]!.realName = v))} />
          <Field label="Ícono">
            <div className="flex flex-wrap gap-1.5">
              {EMOJIS.map((e) => (
                <button key={e} type="button" aria-pressed={c.emoji === e} className="chip-btn bg-papel" style={{ minHeight: 38, padding: '0.2rem 0.55rem', fontSize: '1.05rem' }} onClick={() => set((x) => void (x.characters[i]!.emoji = e))}>
                  {e}
                </button>
              ))}
            </div>
          </Field>
          <Txt label="Foto (opcional)" value={c.image} placeholder="https://…" hint="Una dirección web corta. No pegues la imagen adentro del caso." onChange={(v) => set((x) => void (x.characters[i]!.image = v))} />
        </Card>
      ))}
      <Btn variant="ghost" className="w-full" onClick={() => set((x) => void x.characters.push(emptyChar()))}>
        + Agregar personaje
      </Btn>
    </div>
  )
}

/* ───────────────────────── Paso 3: fichas ───────────────────────── */
function StepFichas({ d, set }: { d: Draft; set: Setter }) {
  const [sel, setSel] = useState(0)
  const i = Math.min(sel, d.characters.length - 1)
  const c = d.characters[i]
  if (!c) return null
  const autoValue = (o: DChar['objectives'][number]) => (o.auto ? `${o.auto.rule}|${o.auto.questionId}` : '')
  const questions = d.ballot.filter((q) => q.text.trim())
  return (
    <div className="space-y-4">
      <Help>La ficha es privada: solo la ve su jugador. Las secciones que se llamen «secreto» aparecen tapadas hasta que el jugador las destapa.</Help>
      <div className="flex flex-wrap gap-2">
        {d.characters.map((x, k) => (
          <Pick key={x.id} on={k === i} onClick={() => setSel(k)}>
            {x.emoji} {nameOf(x, k)}
          </Pick>
        ))}
      </div>
      <Card className="space-y-4">
        <Label>Ficha de {nameOf(c, i)}</Label>
        {c.sections.map((s, k) => (
          <div key={k} className="space-y-2 border-b border-tinta/15 pb-4">
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Txt label="Título de la sección" value={s.title} onChange={(v) => set((x) => void (x.characters[i]!.sections[k]!.title = v))} />
              </div>
              <Mini danger onClick={() => set((x) => void x.characters[i]!.sections.splice(k, 1))}>
                Quitar
              </Mini>
            </div>
            <Txt label="Texto" rows={4} value={s.text} placeholder="Escribilo en segunda persona: «Sos…», «Sabés que…»" onChange={(v) => set((x) => void (x.characters[i]!.sections[k]!.text = v))} />
          </div>
        ))}
        <Btn variant="ghost" className="w-full" onClick={() => set((x) => void x.characters[i]!.sections.push({ title: '', text: '' }))}>
          + Agregar sección
        </Btn>
      </Card>

      <Card className="space-y-4">
        <Label>Objetivos de {nameOf(c, i)}</Label>
        <p className="text-xs text-tinta/65 -mt-1">Algo que quiere lograr esa noche. Suman puntos al final. Podés tildarlo a mano o hacer que se corrija solo con la papeleta.</p>
        {c.objectives.map((o, k) => (
          <div key={o.id} className="space-y-2 border-b border-tinta/15 pb-4">
            <Txt label="Objetivo" rows={2} value={o.text} placeholder="Ej.: Que nadie descubra que debés dinero." onChange={(v) => set((x) => void (x.characters[i]!.objectives[k]!.text = v))} />
            <div className="grid grid-cols-2 gap-2">
              <Num label="Puntos" value={o.points} onChange={(v) => set((x) => void (x.characters[i]!.objectives[k]!.points = v))} />
              <Field label="Tipo">
                <select className="field" value={o.type} onChange={(e) => set((x) => void (x.characters[i]!.objectives[k]!.type = e.target.value as ObjType))}>
                  {OBJ_TYPES.map((t) => (
                    <option key={t.v} value={t.v}>
                      {t.l}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="¿Cómo se comprueba?">
              <select
                className="field"
                value={autoValue(o)}
                onChange={(e) =>
                  set((x) => {
                    const [rule, questionId] = e.target.value.split('|')
                    x.characters[i]!.objectives[k]!.auto = rule && questionId ? { rule: rule as 'nobody_correct' | 'anyone_correct', questionId } : null
                  })
                }
              >
                <option value="">Lo tilda a mano el jugador</option>
                {questions.flatMap((q) => [
                  <option key={`n${q.id}`} value={`nobody_correct|${q.id}`}>
                    Se cumple si nadie acierta: {q.text.trim().slice(0, 40)}
                  </option>,
                  <option key={`a${q.id}`} value={`anyone_correct|${q.id}`}>
                    Se cumple si alguien acierta: {q.text.trim().slice(0, 40)}
                  </option>,
                ])}
              </select>
            </Field>
            <Mini danger onClick={() => set((x) => void x.characters[i]!.objectives.splice(k, 1))}>
              Quitar objetivo
            </Mini>
          </div>
        ))}
        <Btn variant="ghost" className="w-full" onClick={() => set((x) => void x.characters[i]!.objectives.push(emptyObjective()))}>
          + Agregar objetivo
        </Btn>
      </Card>
    </div>
  )
}

/* ───────────────────────── Paso 4: grupos ───────────────────────── */
function StepGrupos({ d, set }: { d: Draft; set: Setter }) {
  return (
    <div className="space-y-4">
      <Help>Un grupo secreto es para los aliados: escribís el texto <strong>una sola vez</strong> y lo reciben todos los integrantes, igualito. Nadie más lo ve. Es opcional.</Help>
      {d.groups.length === 0 && <p className="text-sm text-tinta/65">Todavía no hay grupos.</p>}
      {d.groups.map((g, k) => (
        <Card key={g.id} className="space-y-3">
          <Txt label="Nombre del grupo" value={g.name} placeholder="Ej.: El plan de la noche" onChange={(v) => set((x) => void (x.groups[k]!.name = v))} />
          <Field label="Integrantes" hint="Mínimo 2.">
            <div className="flex flex-wrap gap-2">
              {d.characters.map((c, j) => (
                <Pick key={c.id} on={g.memberIds.includes(c.id)} onClick={() => set((x) => void (x.groups[k]!.memberIds = toggle(x.groups[k]!.memberIds, c.id)))}>
                  {c.emoji} {nameOf(c, j)}
                </Pick>
              ))}
            </div>
          </Field>
          <Txt label="Lo que saben en común" rows={4} value={g.text} placeholder="Todo lo que comparten: el plan, el trato, el secreto." onChange={(v) => set((x) => void (x.groups[k]!.text = v))} />
          <Mini danger onClick={() => set((x) => void x.groups.splice(k, 1))}>
            Quitar grupo
          </Mini>
        </Card>
      ))}
      <Btn variant="ghost" className="w-full" onClick={() => set((x) => void x.groups.push(emptyGroup()))}>
        + Agregar grupo secreto
      </Btn>
    </div>
  )
}

/* ───────────────────────── Paso 5: etapas y pistas ───────────────────────── */
function StageCard({ d, s, k, set }: { d: Draft; s: DStage; k: number; set: Setter }) {
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Label>Etapa {k + 1}</Label>
        <Mini danger onClick={() => d.stages.length > 1 && set((x) => void x.stages.splice(k, 1))}>
          Quitar etapa
        </Mini>
      </div>
      <Txt label="Título" value={s.title} onChange={(v) => set((x) => void (x.stages[k]!.title = v))} />
      <Num label="Duración (minutos)" min={1} value={s.durationMin} onChange={(v) => set((x) => void (x.stages[k]!.durationMin = v))} hint="La anfitriona puede cambiarla después en la sala o durante la partida." />
      <Txt label="Qué pasa en esta etapa (opcional)" rows={3} value={s.briefing} onChange={(v) => set((x) => void (x.stages[k]!.briefing = v))} />
      <Txt label="Consignas para conversar (una por línea, opcional)" rows={3} value={s.prompts} placeholder={'¿Dónde estabas a las 22:00?\n¿Quién tenía motivos?'} onChange={(v) => set((x) => void (x.stages[k]!.prompts = v))} />

      <div className="space-y-3">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-evidencia">Pistas con horario ({s.drops.length})</p>
        {s.drops.map((p, j) => (
          <div key={p.id} className="rounded-lg border-2 border-tinta/25 p-3 space-y-2 bg-papel/60">
            <div className="grid grid-cols-[6rem_1fr] gap-2">
              <Num label="Minuto" value={p.atMin} onChange={(v) => set((x) => void (x.stages[k]!.drops[j]!.atMin = v))} />
              <Txt label="Título" value={p.title} onChange={(v) => set((x) => void (x.stages[k]!.drops[j]!.title = v))} />
            </div>
            <Txt label="Texto de la pista" rows={3} value={p.text} onChange={(v) => set((x) => void (x.stages[k]!.drops[j]!.text = v))} />
            <Field label="¿Quién la recibe?">
              <div className="flex flex-wrap gap-2">
                <Pick on={p.to === 'all'} onClick={() => set((x) => void (x.stages[k]!.drops[j]!.to = 'all'))}>
                  Todos
                </Pick>
                {d.characters.map((c, n) => (
                  <Pick
                    key={c.id}
                    on={p.to !== 'all' && p.to.includes(c.id)}
                    onClick={() =>
                      set((x) => {
                        const drop = x.stages[k]!.drops[j]!
                        const next = toggle(drop.to === 'all' ? [] : drop.to, c.id)
                        drop.to = next.length === 0 ? 'all' : next
                      })
                    }
                  >
                    {c.emoji} {nameOf(c, n)}
                  </Pick>
                ))}
              </div>
            </Field>
            <Mini danger onClick={() => set((x) => void x.stages[k]!.drops.splice(j, 1))}>
              Quitar pista
            </Mini>
          </div>
        ))}
        <Btn variant="ghost" className="w-full" onClick={() => set((x) => void x.stages[k]!.drops.push(emptyDrop(0)))}>
          + Agregar pista
        </Btn>
      </div>
    </Card>
  )
}

function StepEtapas({ d, set }: { d: Draft; set: Setter }) {
  return (
    <div className="space-y-4">
      <Help>El juego avanza por etapas, cada una con su reloj. Las pistas salen solas en el minuto que pongas (0 = al empezar la etapa), para todos o solo para algunos personajes. En total: <strong>{totalMinutes(d)} minutos</strong>.</Help>
      {d.stages.map((s, k) => (
        <StageCard key={s.id} d={d} s={s} k={k} set={set} />
      ))}
      <Btn variant="ghost" className="w-full" onClick={() => set((x) => void x.stages.push(emptyStage(x.stages.length + 1)))}>
        + Agregar etapa
      </Btn>
    </div>
  )
}

/* ───────────────────────── Paso 6: papeleta ───────────────────────── */
function removeQuestion(x: Draft, id: string) {
  x.ballot = x.ballot.filter((q) => q.id !== id)
  x.characters.forEach((c) =>
    c.objectives.forEach((o) => {
      if (o.auto?.questionId === id) o.auto = null
    }),
  )
}

function QuestionCard({ d, q, k, set }: { d: Draft; q: DQuestion; k: number; set: Setter }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label>Pregunta {k + 1}</Label>
        <Mini danger onClick={() => d.ballot.length > 1 && set((x) => removeQuestion(x, q.id))}>
          Quitar
        </Mini>
      </div>
      <Txt label="Pregunta" value={q.text} placeholder="Ej.: ¿Quién se llevó el collar?" onChange={(v) => set((x) => void (x.ballot[k]!.text = v))} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Cómo se responde">
          <select
            className="field"
            value={q.type}
            onChange={(e) =>
              set((x) => {
                const item = x.ballot[k]!
                item.type = e.target.value as QType
                item.answer = []
                if (item.type === 'choice' && item.options.length < 2) item.options = [emptyOption(), emptyOption()]
              })
            }
          >
            {Q_TYPES.map((t) => (
              <option key={t.v} value={t.v}>
                {t.l}
              </option>
            ))}
          </select>
        </Field>
        <Num label="Puntos" value={q.points} onChange={(v) => set((x) => void (x.ballot[k]!.points = v))} />
      </div>
      {q.type === 'characters' && <Num label="¿Cuántos personajes se eligen?" min={2} value={q.count} onChange={(v) => set((x) => void (x.ballot[k]!.count = v))} hint={`Marcá abajo exactamente ${Number.isFinite(q.count) ? q.count : '…'} respuestas correctas.`} />}
      {q.type === 'choice' && (
        <div className="space-y-2">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-tinta/70">Opciones</p>
          {q.options.map((o, j) => (
            <div key={o.id} className="flex gap-2 items-center">
              <input className="field" value={o.label} placeholder={`Opción ${j + 1}`} onChange={(e) => set((x) => void (x.ballot[k]!.options[j]!.label = e.target.value))} />
              <Mini
                danger
                onClick={() =>
                  q.options.length > 2 &&
                  set((x) => {
                    const item = x.ballot[k]!
                    item.options.splice(j, 1)
                    item.answer = item.answer.filter((a) => a !== o.id)
                  })
                }
              >
                ✕
              </Mini>
            </div>
          ))}
          <Mini onClick={() => set((x) => void x.ballot[k]!.options.push(emptyOption()))}>+ Opción</Mini>
        </div>
      )}
      <Field label="Respuesta correcta" hint="Solo la ven los jugadores cuando termina el juego.">
        <div className="flex flex-wrap gap-2">
          {q.type === 'choice'
            ? q.options.map((o, j) => (
                <Pick key={o.id} on={q.answer.includes(o.id)} onClick={() => set((x) => void (x.ballot[k]!.answer = [o.id]))}>
                  {o.label.trim() || `Opción ${j + 1}`}
                </Pick>
              ))
            : d.characters.map((c, j) => (
                <Pick
                  key={c.id}
                  on={q.answer.includes(c.id)}
                  onClick={() => set((x) => void (x.ballot[k]!.answer = q.type === 'character' ? [c.id] : toggle(x.ballot[k]!.answer, c.id)))}
                >
                  {c.emoji} {nameOf(c, j)}
                </Pick>
              ))}
        </div>
      </Field>
    </Card>
  )
}

function StepPapeleta({ d, set }: { d: Draft; set: Setter }) {
  return (
    <div className="space-y-4">
      <Help>La papeleta es lo que contestan todos al final. Es lo que define de qué va tu juego: quién robó, quién mató, quiénes eran aliados, qué pasó en realidad…</Help>
      {d.ballot.map((q, k) => (
        <QuestionCard key={q.id} d={d} q={q} k={k} set={set} />
      ))}
      <Btn variant="ghost" className="w-full" onClick={() => set((x) => void x.ballot.push(emptyQuestion()))}>
        + Agregar pregunta
      </Btn>
      <Card className="space-y-3">
        <Label>La revelación</Label>
        <Txt label="Título" value={d.revealTitle} onChange={(v) => set((x) => void (x.revealTitle = v))} />
        <Txt label="Qué pasó en realidad" rows={5} value={d.revealText} placeholder="La explicación que se lee al terminar, junto con las respuestas correctas." onChange={(v) => set((x) => void (x.revealText = v))} />
      </Card>
    </div>
  )
}

/* ───────────────────────── Paso 7: revisión ───────────────────────── */
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function StepRevision({ d, goto, onUse }: { d: Draft; goto: (s: number) => void; onUse: (caseId: string) => void }) {
  const review = useMemo(() => reviewDraft(d), [d])
  const [note, setNote] = useState('')
  const ok = review.errors.length === 0
  const json = () => JSON.stringify(review.raw, null, 2)
  const useIt = () => {
    const text = JSON.stringify(review.raw)
    if (text.length > MAX_CASE_BYTES) return setNote('El caso es demasiado pesado. Revisá que no haya imágenes pegadas adentro.')
    const data = normalizeFree(JSON.parse(text))
    if (!saveCustomCase(data)) return setNote('El navegador no tiene lugar para guardar el caso. Descargalo como archivo y borrá casos viejos.')
    saveDraft(d)
    onUse(data.id)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json())
      setNote('Copiado.')
    } catch {
      setNote('No se pudo copiar. Usá «Descargar archivo».')
    }
  }
  return (
    <div className="space-y-4">
      {ok ? (
        <div role="status" className="rounded-lg border-2 border-ok bg-ok/10 p-3 text-sm">
          <p className="font-semibold">✔ El caso está completo.</p>
          {review.summary && (
            <p className="mt-1">
              {review.summary.characters} personajes · {review.summary.clues} pistas con horario · {review.summary.durationMin} min · de {review.summary.players.min} a {review.summary.players.max} jugadores.
            </p>
          )}
        </div>
      ) : (
        <div role="alert" className="rounded-lg border-2 border-sello bg-sello/10 p-3 text-sm space-y-2">
          <p className="font-semibold">Falta completar {review.errors.length === 1 ? '1 cosa' : `${review.errors.length} cosas`}:</p>
          <ul className="space-y-2">
            {review.errors.map((e, i) => (
              <li key={i} className="flex gap-2 items-start justify-between">
                <span>• {e.message}</span>
                <button type="button" className="shrink-0 font-mono text-[11px] uppercase underline text-evidencia" onClick={() => goto(e.step)}>
                  {stepName(e.step)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {review.warnings.length > 0 && (
        <div className="rounded-lg border-2 border-resaltador bg-resaltador/20 p-3 text-sm space-y-1">
          <p className="font-semibold">Para mirar (no impide jugar):</p>
          {review.warnings.map((w, i) => (
            <p key={i}>
              • {w.message}{' '}
              <button type="button" className="font-mono text-[11px] uppercase underline text-evidencia" onClick={() => goto(w.step)}>
                {stepName(w.step)}
              </button>
            </p>
          ))}
        </div>
      )}
      <div className="space-y-2">
        <Btn className="w-full" disabled={!ok} onClick={useIt}>
          Guardar y armar una partida con este caso
        </Btn>
        <Btn variant="ghost" className="w-full" onClick={() => download(`${d.caseId}.json`, json())}>
          Descargar archivo (.json)
        </Btn>
        <Btn variant="quiet" className="w-full" onClick={() => void copy()}>
          Copiar el texto del caso
        </Btn>
        {note && (
          <p role="status" className="text-sm text-tinta/75">
            {note}
          </p>
        )}
      </div>
      <p className="text-xs text-tinta/65">El caso queda guardado en este celu o compu. Para jugar, la anfitriona crea la sala desde este mismo dispositivo; los invitados se suman con el código o el QR y no necesitan tener el caso.</p>
    </div>
  )
}

/* ───────────────────────── Editor y pantalla de inicio ───────────────────────── */
function Editor({ initial, onExit, onUse }: { initial: Draft; onExit: () => void; onUse: (caseId: string) => void }) {
  const [draft, setDraft] = useState<Draft>(initial)
  const [step, setStep] = useState(1)
  const [visited, setVisited] = useState<number[]>([1])
  const [saved, setSaved] = useState(true)
  const set: Setter = (fn) => {
    setSaved(false)
    setDraft((prev) => {
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  }
  useEffect(() => {
    if (saved) return
    const t = setTimeout(() => setSaved(saveDraft(draft)), 500)
    return () => clearTimeout(t)
  }, [draft, saved])
  const review = useMemo(() => reviewDraft(draft), [draft])
  const issueSteps = new Set(review.errors.map((e) => e.step))

  const goto = (n: number) => {
    setStep(n)
    setVisited((v) => (v.includes(n) ? v : [...v, n]))
    window.scrollTo({ top: 0 })
  }
  const exit = () => {
    saveDraft(draft)
    onExit()
  }

  return (
    <main className="min-h-screen px-4 py-6 lg:py-10 page-enter">
      <Page>
        <div className="flex items-center justify-between gap-3">
          <button className="font-mono text-xs uppercase tracking-wider px-3 py-2 -ml-3 rounded-lg transition hover:bg-tinta/10 active:scale-95" onClick={exit}>
            ← Mis borradores
          </button>
          <span className="font-mono text-[11px] uppercase tracking-wider text-tinta/60">{saved ? 'Guardado' : 'Guardando…'}</span>
        </div>
        <h1 className="font-editorial text-3xl md:text-4xl font-extrabold mt-2 mb-4">{draft.title.trim() || 'Mi caso nuevo'}</h1>

        <nav aria-label="Pasos" className="flex gap-2 overflow-x-auto pb-3 -mx-1 px-1 mb-4">
          {STEPS.map((name, i) => {
            const n = i + 1
            const warn = n <= 6 && visited.includes(n) && issueSteps.has(n)
            return (
              <button
                key={name}
                type="button"
                aria-current={step === n ? 'step' : undefined}
                onClick={() => goto(n)}
                className={`chip-btn shrink-0 ${step === n ? 'bg-tinta text-papel' : 'bg-papel text-tinta'}`}
              >
                {n}. {name}
                {warn ? ' ⚠' : ''}
              </button>
            )
          })}
        </nav>

        <div className="max-w-2xl">
          {step === 1 && <StepHistoria d={draft} set={set} />}
          {step === 2 && <StepPersonajes d={draft} set={set} />}
          {step === 3 && <StepFichas d={draft} set={set} />}
          {step === 4 && <StepGrupos d={draft} set={set} />}
          {step === 5 && <StepEtapas d={draft} set={set} />}
          {step === 6 && <StepPapeleta d={draft} set={set} />}
          {step === 7 && <StepRevision d={draft} goto={goto} onUse={onUse} />}

          <div className="flex gap-3 mt-8">
            {step > 1 && (
              <Btn variant="quiet" className="flex-1" onClick={() => goto(step - 1)}>
                ← Anterior
              </Btn>
            )}
            {step < 7 && (
              <Btn className="flex-1" onClick={() => goto(step + 1)}>
                {step === 6 ? 'Revisar →' : 'Siguiente →'}
              </Btn>
            )}
          </div>
        </div>
      </Page>
    </main>
  )
}

export function ArmarCaso({ onBack, onUse }: { onBack: () => void; onUse: (caseId: string) => void }) {
  const [drafts, setDrafts] = useState(() => listDrafts())
  const [draft, setDraft] = useState<Draft | null>(null)

  if (draft) {
    return (
      <Editor
        key={draft.draftId}
        initial={draft}
        onExit={() => {
          setDrafts(listDrafts())
          setDraft(null)
        }}
        onUse={onUse}
      />
    )
  }
  return (
    <main className="min-h-screen px-4 py-6 lg:py-10 page-enter">
      <Page>
        <button className="font-mono text-xs uppercase tracking-wider px-3 py-2 -ml-3 rounded-lg transition hover:bg-tinta/10 active:scale-95" onClick={onBack}>
          ← Volver
        </button>
        <h1 className="font-editorial text-4xl font-extrabold mt-2 mb-2">Armar mi caso</h1>
        <p className="text-tinta/75 mb-6 max-w-2xl">Un juego de rol con personajes, secretos, pistas con horario y una papeleta final. Va en 7 pasos cortos y se guarda solo en este dispositivo.</p>

        <div className="lg:grid lg:grid-cols-2 lg:gap-12 lg:items-start space-y-8 lg:space-y-0">
          <div>
            <Label>Empezar de una plantilla</Label>
            <div className="space-y-3">
              {BUILDER_TEMPLATES.map((t) => (
                <button key={t.key} type="button" className="card w-full p-4 text-left transition hover:-translate-y-0.5 active:scale-[0.99]" onClick={() => setDraft(t.make())}>
                  <span className="font-editorial text-lg font-extrabold">
                    {t.emoji} {t.title}
                  </span>
                  <span className="block text-sm text-tinta/75 mt-1">{t.desc}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Mis borradores</Label>
            {drafts.length === 0 && <p className="text-sm text-tinta/65">Todavía no armaste ninguno.</p>}
            <div className="space-y-3">
              {drafts.map((x) => (
                <Card key={x.draftId} className="flex items-center justify-between gap-3">
                  <button type="button" className="text-left min-w-0 flex-1" onClick={() => setDraft(x)}>
                    <span className="block font-editorial font-extrabold truncate">{x.title.trim() || 'Sin título'}</span>
                    <span className="block text-xs text-tinta/65">
                      {x.characters.length} personajes · {x.stages.length} etapas · editado {new Date(x.updatedAt).toLocaleDateString('es-AR')}
                    </span>
                  </button>
                  <Mini
                    danger
                    onClick={() => {
                      if (window.confirm('¿Borrar este borrador? No se puede deshacer.')) {
                        deleteDraft(x.draftId)
                        setDrafts(listDrafts())
                      }
                    }}
                  >
                    Borrar
                  </Mini>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </Page>
    </main>
  )
}
