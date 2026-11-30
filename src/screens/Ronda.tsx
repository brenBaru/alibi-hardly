import { useState } from 'react'
import { Btn, Card, Label } from '../components/ui'
import { RoundTimer } from '../components/RoundTimer'
import type { MysteryCase } from '../core/caseTypes'
import type { Player, Session } from '../core/types'
import { roundNumberOf } from '../core/gameLogic'
import { ES } from '../i18n/es'
import { useGame } from '../state/gameStore'

const TITLES = {
  1: ES.rounds.r1_alibis,
  2: ES.rounds.r2_evidence,
  3: ES.rounds.r3_accusation,
} as const

export function RoundBar({ session, caseData, viewer }: { session: Session; caseData: MysteryCase; viewer: Player }) {
  const advance = useGame((s) => s.advance)
  const [showScript, setShowScript] = useState(false)
  const n = roundNumberOf(session.phase)
  const round = caseData.rounds.find((r) => r.number === n)
  if (n === 0 || !round) return null

  return (
    <Card className="mb-4 border-evidencia/40">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-xs uppercase tracking-widest text-evidencia">{TITLES[n as 1 | 2 | 3]}</p>
        <RoundTimer endsAt={session.roundEndsAt} />
      </div>

      <div className="mt-3">
        <Label>{ES.rounds.prompts}</Label>
        <ul className="space-y-1 text-sm">
          {round.prompts.map((p, i) => (
            <li key={i}>▸ {p}</li>
          ))}
        </ul>
      </div>

      {viewer.isHost && (
        <div className="mt-3 space-y-2">
          <button
            className="font-mono text-[11px] uppercase tracking-widest text-white/60 underline"
            onClick={() => setShowScript(!showScript)}
          >
            {ES.rounds.hostScript}
          </button>
          {showScript && (
            <p className="text-sm leading-relaxed bg-fondo rounded p-3 border border-white/10">{round.hostScript}</p>
          )}
          <Btn className="w-full" onClick={advance}>
            {n === 3 ? ES.rounds.openVerdict : ES.rounds.advance}
          </Btn>
        </div>
      )}
      {!viewer.isHost && <p className="text-xs text-white/50 mt-3">{ES.rounds.hostOnly}</p>}
    </Card>
  )
}
