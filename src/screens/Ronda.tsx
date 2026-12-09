import { useState } from 'react'
import { Btn, Card, Label } from '../components/ui'
import { RoundTimer } from '../components/RoundTimer'
import type { MysteryCase } from '../core/caseTypes'
import type { Player, Session } from '../core/types'
import { roundNumberOf } from '../core/gameLogic'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'

export const ROUND_TITLES = {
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
    <Card className="mb-6 border-2 border-tinta bg-papel">
      <div className="lg:grid lg:grid-cols-[1fr_auto] lg:gap-8 lg:items-start">
        <div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="font-editorial text-xl md:text-2xl font-extrabold">{ROUND_TITLES[n as 1 | 2 | 3]}</h2>
            <RoundTimer endsAt={session.roundEndsAt} pausedLeftMs={session.pausedLeftMs} />
          </div>
          <div className="mt-4">
            <details className="lg:hidden">
              <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-evidencia hover:text-sello transition">
                {ES.rounds.prompts} ({round.prompts.length})
              </summary>
              <ul className="space-y-1.5 text-[0.95rem] mt-3">
                {round.prompts.map((p, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-sello font-bold">▸</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </details>
            <div className="hidden lg:block">
              <Label>{ES.rounds.prompts}</Label>
              <ul className="space-y-1.5 text-[0.95rem]">
                {round.prompts.map((p, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-sello font-bold">▸</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-4 lg:mt-0 lg:w-72 space-y-3">
          {viewer.isHost ? (
            <>
              <button
                className="font-mono text-[11px] uppercase tracking-widest text-evidencia underline underline-offset-4 hover:text-sello transition"
                onClick={() => setShowScript(!showScript)}
              >
                {ES.rounds.hostScript}
              </button>
              {showScript && (
                <p className="text-sm leading-relaxed bg-resaltador/40 rounded-lg p-3 border-2 border-tinta/60 anim-fade">
                  {round.hostScript}
                </p>
              )}
              <Btn className="w-full" onClick={advance}>
                {n === 3 ? ES.rounds.openVerdict : ES.rounds.advance}
              </Btn>
            </>
          ) : (
            <p className="text-xs text-tinta/65">{ES.rounds.hostOnly}</p>
          )}
        </div>
      </div>
    </Card>
  )
}
