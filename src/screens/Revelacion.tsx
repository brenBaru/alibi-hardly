import { useMemo, useState } from 'react'
import { AppShell } from '../components/AppShell'
import { Btn, Card, Chip, Label, Page } from '../components/ui'
import type { MysteryCase } from '../core/caseTypes'
import { ownerIds, ownerLabel } from '../core/gameLogic'
import { scoreOwner } from '../core/scoring'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/gameStore'

export function Revelacion({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const verdicts = useGame((s) => s.verdicts)
  const notebooks = useGame((s) => s.notebooks)
  const objectivesDone = useGame((s) => s.objectivesDone)
  const reset = useGame((s) => s.reset)
  const [shown, setShown] = useState(false)

  const sol = caseData.solution
  const clueTitle = (id: string) => caseData.clues.find((c) => c.id === id)?.title ?? id
  const culprit = caseData.characters.find((c) => c.id === sol.culpritId)
  const statementOf = (id: string) => caseData.characters.flatMap((c) => c.dossier.schedule).find((s) => s.id === id)
  const placeName = (id?: string) => caseData.locations.find((l) => l.id === id)?.name ?? ''

  const ranking = useMemo(() => {
    return ownerIds(session)
      .map((id) => {
        let objectivePoints = 0
        if (session.mode === 'A') {
          const player = session.players.find((p) => p.id === id)
          const ch = caseData.characters.find((c) => c.id === player?.characterId)
          const doneIds = objectivesDone[id] ?? []
          objectivePoints = (ch?.dossier.objectives ?? []).filter((o) => doneIds.includes(o.id)).reduce((n, o) => n + o.points, 0)
        }
        return { id, score: scoreOwner(sol, verdicts[id], notebooks[id], objectivePoints) }
      })
      .sort((a, b) => b.score.total - a.score.total)
  }, [session, caseData, sol, verdicts, notebooks, objectivesDone])

  const best = Math.max(1, ...ranking.map((r) => r.score.total))

  if (!shown) {
    return (
      <AppShell session={session}>
        <Page className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center space-y-8 max-w-sm">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-tinta/65">{caseData.meta.fileNumber}</p>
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
          <p className="font-mono text-xs uppercase tracking-widest text-sello font-semibold">{caseData.meta.fileNumber}</p>
          <h1 className="font-editorial text-4xl md:text-5xl font-extrabold leading-tight">{ES.reveal.title}</h1>
        </div>

        <div className="space-y-8 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-12 lg:items-start">
          <div className="space-y-8">
            <Card className="border-2 border-sello card-taped pt-7 text-center lg:text-left">
              <span className="stamp stamp-slam absolute top-3 right-3 text-xs">{ES.reveal.guilty}</span>
              <Label>{ES.reveal.culprit}</Label>
              <p className="font-editorial text-3xl font-extrabold">
                {culprit?.avatar.emoji} {culprit?.name}
              </p>
              <p className="text-sm mt-4 text-left">
                <b>{ES.reveal.method}:</b> {sol.method.label}
              </p>
              <p className="text-sm mt-1.5 text-left">
                <b>{ES.reveal.motive}:</b> {sol.motive.label}
              </p>
              <p className="text-sm mt-1.5 text-left">
                <b>{ES.reveal.keyClue}:</b> {clueTitle(sol.keyClueId)}
              </p>
            </Card>

            <div>
              <Label>{ES.reveal.ranking}</Label>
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
                        <li key={j} className="flex justify-between font-mono text-[11px] text-tinta/70">
                          <span>{l.label}</span>
                          <span className={l.points < 0 ? 'text-sello font-semibold' : l.points > 0 ? 'text-ok font-semibold' : ''}>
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

            <div>
              <Label>{ES.reveal.redHerrings}</Label>
              <ul className="space-y-3">
                {sol.redHerringNotes.map((n) => (
                  <li key={n.clueId} className="card p-3">
                    <p className="font-editorial text-base font-bold">{clueTitle(n.clueId)}</p>
                    <p className="text-sm text-tinta/80 mt-1">{n.explanation}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <Label>{ES.reveal.steps}</Label>
              <ol className="space-y-3">
                {[...sol.steps]
                  .sort((a, b) => a.order - b.order)
                  .map((s) => (
                    <li key={s.order} className="card p-3">
                      <p className="text-[0.95rem] leading-relaxed">
                        <span className="font-mono font-semibold text-sello mr-2">{s.order}.</span>
                        {s.text}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {s.clueIds.map((id) => (
                          <Chip key={id}>🔎 {clueTitle(id)}</Chip>
                        ))}
                      </div>
                    </li>
                  ))}
              </ol>
            </div>

            <div>
              <Label>{ES.reveal.lies}</Label>
              <ul className="space-y-3">
                {sol.lies.map((l) => {
                  const ch = caseData.characters.find((c) => c.id === l.characterId)
                  const st = statementOf(l.statementId)
                  return (
                    <li key={l.statementId} className="card p-3 space-y-1.5 border-sello/50 border-2">
                      <p className="font-editorial text-base font-bold">
                        ⛔ {ch?.avatar.emoji} {ch?.name}
                        <span className="font-mono text-[11px] font-normal text-tinta/60 ml-2">
                          {st?.from}–{st?.to}
                        </span>
                      </p>
                      <p className="text-sm">
                        <b>{ES.reveal.claimed}:</b> {st?.claimedActivity}
                      </p>
                      <p className="text-sm">
                        <b>{ES.reveal.truth}:</b> {st?.trueActivity} ({placeName(st?.trueLocationId)})
                      </p>
                      <p className="text-sm text-tinta/75">
                        <b>{ES.reveal.whyLied}:</b> {l.whyTheyLied}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="font-mono text-[10px] uppercase text-tinta/60">{ES.reveal.refutedBy}</span>
                        {l.refutedByClueIds.map((id) => (
                          <Chip key={id} color="#1f4e9c">
                            {clueTitle(id)}
                          </Chip>
                        ))}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>

        <div className="max-w-md mx-auto">
          <Btn className="w-full" onClick={reset}>
            {ES.reveal.playAgain}
          </Btn>
        </div>
      </Page>
    </AppShell>
  )
}
