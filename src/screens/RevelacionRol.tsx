import { useMemo, useState } from 'react'
import { AppShell } from '../components/AppShell'
import { Btn, Card, Label, Page } from '../components/ui'
import type { FreeQuestion, MysteryCase } from '../core/caseTypes'
import { ownerIds, ownerLabel } from '../core/gameLogic'
import { questionPoints, scoreFree } from '../core/scoringFree'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'
import { useViewer } from '../state/useViewer'

export function RevelacionRol({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const results = session.results
  const reset = useGame((s) => s.reset)
  const viewer = useViewer(session)
  const [shown, setShown] = useState(false)
  const free = caseData.free!

  const ranking = useMemo(
    () =>
      ownerIds(session)
        .map((id) => ({ id, score: scoreFree(caseData, session, results, id) }))
        .sort((a, b) => b.score.total - a.score.total),
    [session, caseData, results],
  )
  const best = Math.max(1, ...ranking.map((r) => r.score.total))
  const labelOf = (q: FreeQuestion, id: string) =>
    (q.type === 'choice' ? q.options?.find((o) => o.id === id)?.label : caseData.characters.find((c) => c.id === id)?.name) ?? id
  const mineId = viewer.id
  const mine = results?.verdicts[mineId]

  if (!shown) {
    return (
      <AppShell session={session}>
        <Page className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center space-y-8 max-w-sm">
            <h1 className="font-editorial text-4xl md:text-5xl font-extrabold leading-tight">{ES.reveal.suspense}</h1>
            <Btn className="w-full" onClick={() => setShown(true)}>
              {ES.reveal.discover}
            </Btn>
          </div>
        </Page>
      </AppShell>
    )
  }

  return (
    <AppShell session={session}>
      <Page className="space-y-8">
        <div className="text-center lg:text-left">
          <h1 className="font-editorial text-4xl md:text-5xl font-extrabold leading-tight">{free.reveal.title || ES.rol.truthTitle}</h1>
        </div>

        <div className="space-y-8 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-12 lg:items-start">
          <div className="space-y-8">
            <Card className="border-2 border-sello card-taped pt-7">
              <p className="text-[0.95rem] leading-relaxed whitespace-pre-line">{free.reveal.text}</p>
            </Card>

            <div>
              <Label>{ES.rol.results}</Label>
              <ul className="space-y-3">
                {free.ballot.map((q) => {
                  const correct = free.answers[q.id] ?? []
                  const given = mine?.answers?.[q.id]
                  const pts = mine ? questionPoints(q, correct, given) : 0
                  return (
                    <li key={q.id} className="card p-3 space-y-1">
                      <p className="font-editorial text-base font-bold">{q.text}</p>
                      <p className="text-sm">
                        <b>{ES.rol.answerWas}:</b> {correct.map((id) => labelOf(q, id)).join(' · ')}
                      </p>
                      <p className={`text-sm ${pts > 0 ? 'text-ok font-semibold' : 'text-tinta/70'}`}>
                        <b>{ES.rol.yourAnswer}:</b> {given?.map((id) => labelOf(q, id)).join(' · ') || ES.rol.noAnswer} ({pts > 0 ? '+' : ''}
                        {pts})
                      </p>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>

          <div>
            <Label>{ES.rol.ranking}</Label>
            <ol className="space-y-3">
              {ranking.map((r, i) => (
                <li key={r.id} className="card p-3 entra" style={{ animationDelay: `${i * 140}ms` }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-editorial text-lg font-bold">
                      {i === 0 ? '🏆' : `${i + 1}.`} {ownerLabel(session, r.id)}
                    </span>
                    <span className="font-mono font-semibold text-evidencia">
                      {r.score.total} {ES.reveal.points}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-tinta/10 mt-2 overflow-hidden">
                    <div className="h-full bg-sello rounded-full" style={{ width: `${(r.score.total / best) * 100}%` }} />
                  </div>
                  {!r.score.sealed && <p className="text-xs text-sello mt-1">{ES.reveal.noVerdict}</p>}
                  <ul className="mt-2 space-y-0.5">
                    {r.score.lines.map((l, j) => (
                      <li key={j} className="flex justify-between gap-3 font-mono text-[11px] text-tinta/70">
                        <span>{l.label}</span>
                        <span className={l.points > 0 ? 'text-ok font-semibold' : ''}>
                          {l.points > 0 ? '+' : ''}
                          {l.points}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="max-w-md mx-auto">
          <Btn className="w-full" onClick={reset}>
            {ES.rol.playAgain}
          </Btn>
        </div>
      </Page>
    </AppShell>
  )
}
