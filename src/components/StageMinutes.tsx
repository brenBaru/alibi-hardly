import { useState } from 'react'
import { Label } from './ui'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'
import type { MysteryCase } from '../core/caseTypes'
import type { Session } from '../core/types'

/** El anfitrión cambia los minutos de cada etapa (Juego de rol). */
export function StageMinutes({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const setStageMinutes = useGame((s) => s.setStageMinutes)
  const [drafts, setDrafts] = useState<Record<number, string>>({})
  const stages = caseData.free?.stages ?? []
  if (stages.length === 0) return null
  const current = session.phase === 'play' ? session.stageIndex : -1
  const finished = (i: number) => session.phase === 'verdict' || session.phase === 'reveal' || (current >= 0 && i < current)

  const commit = (i: number) => {
    const raw = drafts[i]
    if (raw === undefined) return
    const n = Number(raw)
    if (Number.isFinite(n) && n >= 1) setStageMinutes(i, n)
    setDrafts((d) => {
      const { [i]: _drop, ...rest } = d
      void _drop
      return rest
    })
  }

  return (
    <div>
      <Label>{ES.rol.stageMinutes}</Label>
      <p className="text-xs text-tinta/70 mb-3">{ES.rol.stageMinutesHelp}</p>
      <ul className="space-y-2">
        {stages.map((st, i) => {
          const value = drafts[i] ?? String(session.stageMinutes?.[i] ?? st.durationMin)
          return (
            <li key={st.id} className={`card p-2.5 flex items-center gap-2 ${i === current ? 'border-2 border-tinta bg-resaltador/40' : ''}`}>
              <span className="flex-1 min-w-0 truncate text-sm">
                {i + 1}. {st.title}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={240}
                aria-label={`${ES.rol.stageMinutes}: ${st.title}`}
                disabled={finished(i)}
                value={value}
                onChange={(e) => setDrafts({ ...drafts, [i]: e.target.value })}
                onBlur={() => commit(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                }}
                className="field field-sm w-20 text-center"
              />
              <span className="font-mono text-[10px] text-tinta/60 uppercase">{ES.rol.minutes}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
