import { useState } from 'react'
import type { MysteryCase } from '../core/caseTypes'
import { ES } from '../i18n/es'
import { emptyNotebook } from '../state/gameStore'
import { useGame } from '../state/useGame'
import { Cronograma } from './Cronograma'
import { FichaSospechoso } from './FichaSospechoso'
import { Btn, Label } from './ui'

export function Libreta({
  caseData,
  ownerId,
  excludeCharacterId,
  canStamp,
}: {
  caseData: MysteryCase
  ownerId: string
  excludeCharacterId?: string
  canStamp: boolean
}) {
  const stored = useGame((s) => s.notebooks[ownerId])
  const nb = stored ?? emptyNotebook()
  const setMark = useGame((s) => s.setMark)
  const addNote = useGame((s) => s.addNote)
  const removeNote = useGame((s) => s.removeNote)
  const toggleLiarStamp = useGame((s) => s.toggleLiarStamp)

  const [text, setText] = useState('')
  const [about, setAbout] = useState('')

  const suspects = caseData.characters.filter((c) => c.id !== excludeCharacterId)
  const stamped = nb.liarStamps.map((s) => s.statementId)
  const nameOf = (id?: string) => caseData.characters.find((c) => c.id === id)?.name ?? ES.notebook.general

  const submit = () => {
    addNote(ownerId, text, about || undefined)
    setText('')
  }

  return (
    <div className="space-y-6">
      {!canStamp && <p className="text-xs text-tinta/80 bg-resaltador/50 border-2 border-tinta/60 rounded-lg p-2.5">🔒 {ES.notebook.stampsLocked}</p>}

      <div className="space-y-3">
        {suspects.map((c) => {
          const publicClaims = c.dossier.schedule.filter((s) => s.isPublic !== false)
          return (
            <FichaSospechoso
              key={c.id}
              character={c}
              mark={nb.marks[c.id] ?? 'none'}
              onMark={(m) => setMark(ownerId, c.id, m)}
            >
              <details className="mt-3">
                <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-widest text-evidencia">
                  {ES.notebook.claimsOf}
                </summary>
                <div className="mt-3">
                  <Cronograma
                    statements={publicClaims}
                    locations={caseData.locations}
                    start={caseData.meta.timeframe.start}
                    end={caseData.meta.timeframe.end}
                    stamped={stamped}
                    onToggleStamp={canStamp ? (id) => toggleLiarStamp(ownerId, id) : undefined}
                  />
                </div>
              </details>
            </FichaSospechoso>
          )
        })}
      </div>

      <div>
        <Label>{ES.notebook.notes}</Label>
        <div className="space-y-2">
          <select
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            className="field"
          >
            <option value="">{ES.notebook.general}</option>
            {caseData.characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={ES.notebook.notePlaceholder}
            rows={2}
            className="field"
          />
          <Btn variant="ghost" className="w-full" disabled={!text.trim()} onClick={submit}>
            + {ES.notebook.save}
          </Btn>
        </div>
        <ul className="mt-3 space-y-2">
          {nb.notes.length === 0 && <li className="text-sm text-tinta/60">{ES.notebook.noNotes}</li>}
          {nb.notes.map((n) => (
            <li key={n.id} className="card p-3 text-sm flex justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase text-evidencia font-semibold">{nameOf(n.characterId)}</p>
                <p>{n.text}</p>
              </div>
              <button className="text-tinta/60 text-xs font-mono uppercase px-2 rounded hover:bg-sello/10 hover:text-sello transition" onClick={() => removeNote(ownerId, n.id)}>
                {ES.notebook.remove}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
