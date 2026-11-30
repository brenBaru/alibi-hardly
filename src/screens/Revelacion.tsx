import { useMemo } from 'react'
import { AppShell } from '../components/AppShell'
import { Btn, Card, Chip, Label } from '../components/ui'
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

  const sol = caseData.solution
  const clueTitle = (id: string) => caseData.clues.find((c) => c.id === id)?.title ?? id
  const culprit = caseData.characters.find((c) => c.id === sol.culpritId)
  const statementOf = (id: string) =>
    caseData.characters.flatMap((c) => c.dossier.schedule).find((s) => s.id === id)
  const placeName = (id?: string) => caseData.locations.find((l) => l.id === id)?.name ?? ''

  const ranking = useMemo(() => {
    return ownerIds(session)
      .map((id) => {
        let objectivePoints = 0
        if (session.mode === 'A') {
          const player = session.players.find((p) => p.id === id)
          const ch = caseData.characters.find((c) => c.id === player?.characterId)
          const doneIds = objectivesDone[id] ?? []
          objectivePoints = (ch?.dossier.objectives ?? [])
            .filter((o) => doneIds.includes(o.id))
            .reduce((n, o) => n + o.points, 0)
        }
        return { id, score: scoreOwner(sol, verdicts[id], notebooks[id], objectivePoints) }
      })
      .sort((a, b) => b.score.total - a.score.total)
  }, [session, caseData, sol, verdicts, notebooks, objectivesDone])

  return (
    <AppShell session={session}>
      <div className="max-w-md mx-auto space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-sello">{caseData.meta.fileNumber}</p>
          <h1 className="font-editorial text-4xl leading-tight">{ES.reveal.title}</h1>
        </div>

        <Card className="border-sello">
          <Label>{ES.reveal.culprit}</Label>
          <p className="font-editorial text-2xl">
            {culprit?.avatar.emoji} {culprit?.name}
          </p>
          <p className="text-sm mt-3">
            <b>{ES.reveal.method}:</b> {sol.method.label}
          </p>
          <p className="text-sm mt-1">
            <b>{ES.reveal.motive}:</b> {sol.motive.label}
          </p>
          <p className="text-sm mt-1">
            <b>{ES.reveal.keyClue}:</b> {clueTitle(sol.keyClueId)}
          </p>
        </Card>

        <div>
          <Label>{ES.reveal.ranking}</Label>
          <ol className="space-y-2">
            {ranking.map((r, i) => (
              <li key={r.id} className="bg-papel border border-white/10 rounded-lg p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-editorial text-lg">
                    {i === 0 ? '🏆' : `${i + 1}.`} {ownerLabel(session, r.id)}
                  </span>
                  <span className="font-mono text-evidencia">
                    {r.score.total} {ES.reveal.points}
                  </span>
                </div>
                {!r.score.sealed && <p className="text-xs text-sello mt-1">{ES.reveal.noVerdict}</p>}
                <ul className="mt-2 space-y-0.5">
                  {r.score.lines.map((l, j) => (
                    <li key={j} className="flex justify-between font-mono text-[11px] text-white/60">
                      <span>{l.label}</span>
                      <span className={l.points < 0 ? 'text-sello' : l.points > 0 ? 'text-evidencia' : ''}>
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
          <Label>{ES.reveal.steps}</Label>
          <ol className="space-y-3">
            {[...sol.steps]
              .sort((a, b) => a.order - b.order)
              .map((s) => (
                <li key={s.order} className="bg-papel border border-white/10 rounded-lg p-3">
                  <p className="text-sm leading-relaxed">
                    <span className="font-mono text-evidencia mr-2">{s.order}.</span>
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
                <li key={l.statementId} className="bg-papel border border-sello/40 rounded-lg p-3 space-y-1.5">
                  <p className="font-editorial text-base">
                    ⛔ {ch?.avatar.emoji} {ch?.name}
                    <span className="font-mono text-[11px] text-white/50 ml-2">
                      {st?.from}–{st?.to}
                    </span>
                  </p>
                  <p className="text-sm">
                    <b>{ES.reveal.claimed}:</b> {st?.claimedActivity}
                  </p>
                  <p className="text-sm">
                    <b>{ES.reveal.truth}:</b> {st?.trueActivity} ({placeName(st?.trueLocationId)})
                  </p>
                  <p className="text-sm text-white/70">
                    <b>{ES.reveal.whyLied}:</b> {l.whyTheyLied}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="font-mono text-[10px] uppercase text-white/50">{ES.reveal.refutedBy}</span>
                    {l.refutedByClueIds.map((id) => (
                      <Chip key={id} color="#E3B341">
                        {clueTitle(id)}
                      </Chip>
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <div>
          <Label>{ES.reveal.redHerrings}</Label>
          <ul className="space-y-2">
            {sol.redHerringNotes.map((n) => (
              <li key={n.clueId} className="bg-papel border border-white/10 rounded-lg p-3">
                <p className="font-editorial text-base">{clueTitle(n.clueId)}</p>
                <p className="text-sm text-white/70 mt-1">{n.explanation}</p>
              </li>
            ))}
          </ul>
        </div>

        <Btn className="w-full" onClick={reset}>
          {ES.reveal.playAgain}
        </Btn>
      </div>
    </AppShell>
  )
}
