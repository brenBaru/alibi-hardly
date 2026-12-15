import { useState } from 'react'
import { AppShell } from '../components/AppShell'
import { Btn, Card, Label } from '../components/ui'
import type { FreeQuestion, MysteryCase } from '../core/caseTypes'
import { DEBUG } from '../core/debug'
import { ownerIds, ownerLabel, ownerOf } from '../core/gameLogic'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'
import { useViewer } from '../state/useViewer'

type Answers = Record<string, string[]>

function options(q: FreeQuestion, c: MysteryCase) {
  return q.type === 'choice' ? (q.options ?? []) : c.characters.map((ch) => ({ id: ch.id, label: `${ch.avatar.emoji} ${ch.name}` }))
}

function complete(q: FreeQuestion, a: string[] | undefined): boolean {
  if (!a) return false
  if (q.type === 'characters') return a.filter(Boolean).length === (q.count ?? 2) && new Set(a).size === a.length
  return a.length === 1 && !!a[0]
}

export function VeredictoRol({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const verdicts = useGame((s) => s.verdicts)
  const sealVerdict = useGame((s) => s.sealVerdict)
  const fillDemoVerdicts = useGame((s) => s.fillDemoVerdicts)
  const advance = useGame((s) => s.advance)
  const viewer = useViewer(session)
  const ownerId = ownerOf(session, viewer)
  const mine = verdicts[ownerId]
  const owners = ownerIds(session)
  const sealedCount = owners.filter((id) => session.sealedOwnerIds.includes(id)).length
  const ballot = caseData.free!.ballot

  const [answers, setAnswers] = useState<Answers>({})
  const [armed, setArmed] = useState(false)
  const [warn, setWarn] = useState(false)

  const labelOf = (q: FreeQuestion, id: string) => options(q, caseData).find((o) => o.id === id)?.label ?? id

  const seal = () => {
    if (!ballot.every((q) => complete(q, answers[q.id]))) {
      setWarn(true)
      return
    }
    setWarn(false)
    if (!armed) {
      setArmed(true)
      window.setTimeout(() => setArmed(false), 4000)
      return
    }
    sealVerdict(ownerId, { culpritId: '', methodId: '', motiveId: '', keyClueId: '', answers })
    setArmed(false)
  }

  const setOne = (q: FreeQuestion, index: number, value: string) => {
    const current = [...(answers[q.id] ?? [])]
    current[index] = value
    setAnswers({ ...answers, [q.id]: current })
  }

  return (
    <AppShell session={session}>
      <div className="w-full max-w-md md:max-w-xl mx-auto space-y-6">
        <div>
          <h1 className="font-editorial text-4xl font-extrabold">{ES.rol.ballotTitle}</h1>
          <p className="font-mono text-[11px] uppercase tracking-widest text-evidencia font-semibold mt-1">
            {ES.verdict.viewerLabel}: {ownerLabel(session, ownerId)}
          </p>
        </div>

        {mine ? (
          <Card className="border-2 border-ok bg-ok/10 space-y-2">
            <p className="stamp stamp-ok stamp-slam text-sm">✔ {ES.verdict.sealed}</p>
            {ballot.map((q) => (
              <p key={q.id} className="text-sm">
                <b>{q.text}</b>
                <br />
                {(mine.answers?.[q.id] ?? []).map((id) => labelOf(q, id)).join(' · ') || ES.rol.noAnswer}
              </p>
            ))}
          </Card>
        ) : (
          <div className="space-y-5">
            {ballot.map((q, qi) => {
              const opts = options(q, caseData)
              const slots = q.type === 'characters' ? (q.count ?? 2) : 1
              return (
                <div key={q.id}>
                  <Label>
                    {qi + 1} · {q.text}
                  </Label>
                  {q.type === 'characters' && <p className="text-xs text-tinta/65 mb-1">{ES.rol.pickMany.replace('{n}', String(slots))}</p>}
                  <div className="space-y-2">
                    {Array.from({ length: slots }, (_, i) => (
                      <select
                        key={i}
                        aria-label={`${q.text} ${i + 1}`}
                        value={answers[q.id]?.[i] ?? ''}
                        onChange={(e) => setOne(q, i, e.target.value)}
                        className="field"
                      >
                        <option value="">{ES.rol.pickOne}</option>
                        {opts.map((o) => (
                          <option key={o.id} value={o.id} disabled={q.type === 'characters' && (answers[q.id] ?? []).some((v, j) => j !== i && v === o.id)}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    ))}
                  </div>
                </div>
              )
            })}
            {warn && <p className="text-sm text-sello font-semibold">{ES.rol.incomplete}</p>}
            {armed && <p className="text-sm font-semibold bg-resaltador/60 border-2 border-tinta rounded-lg p-2 anim-fade">{ES.rol.confirmSeal}</p>}
            <Btn className="w-full" onClick={seal}>
              {armed ? `⚠ ${ES.rol.sealBallot}` : ES.rol.sealBallot}
            </Btn>
          </div>
        )}

        <Card>
          <Label>
            {ES.verdict.waiting}: {sealedCount} {ES.verdict.of} {owners.length}
          </Label>
          <ul className="space-y-1 text-sm">
            {owners.map((id) => (
              <li key={id} className={session.sealedOwnerIds.includes(id) ? 'text-ok font-semibold' : 'text-tinta/60'}>
                {session.sealedOwnerIds.includes(id) ? '✔' : '○'} {ownerLabel(session, id)}
              </li>
            ))}
          </ul>
        </Card>

        {viewer.isHost ? (
          <div className="space-y-2">
            <Btn className="w-full" disabled={sealedCount === 0} onClick={advance}>
              {ES.rol.revealBtn}
            </Btn>
            {DEBUG && (
              <Btn variant="quiet" className="w-full" disabled={sealedCount === owners.length} onClick={fillDemoVerdicts}>
                {ES.verdict.fillDemo}
              </Btn>
            )}
          </div>
        ) : (
          <p className="text-xs text-tinta/60">{ES.verdict.hostOnly}</p>
        )}
      </div>
    </AppShell>
  )
}
