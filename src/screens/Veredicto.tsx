import { useState } from 'react'
import { AppShell } from '../components/AppShell'
import { Btn, Card, Label } from '../components/ui'
import type { MysteryCase } from '../core/caseTypes'
import { DEBUG } from '../core/debug'
import { ownerIds, ownerLabel, ownerOf } from '../core/gameLogic'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'
import { useViewer } from '../state/useViewer'

function Field({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { id: string; label: string }[]
}) {
  return (
    <div>
      <Label>{label}</Label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field"
      >
        <option value="">{ES.verdict.choose}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export function Veredicto({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const verdicts = useGame((s) => s.verdicts)
  const sealVerdict = useGame((s) => s.sealVerdict)
  const fillDemoVerdicts = useGame((s) => s.fillDemoVerdicts)
  const advance = useGame((s) => s.advance)

  const viewer = useViewer(session)
  const ownerId = ownerOf(session, viewer)
  const mine = verdicts[ownerId]
  const owners = ownerIds(session)
  const sealedCount = owners.filter((id) => session.sealedOwnerIds.includes(id)).length

  const [culprit, setCulprit] = useState('')
  const [method, setMethod] = useState('')
  const [motive, setMotive] = useState('')
  const [keyClue, setKeyClue] = useState('')
  const [armed, setArmed] = useState(false)
  const [warn, setWarn] = useState(false)

  const opts = caseData.solution.verdictOptions
  const clueOptions = opts.keyClueIds.map((id) => ({
    id,
    label: caseData.clues.find((c) => c.id === id)?.title ?? id,
  }))
  const culpritOptions = caseData.characters.map((c) => ({ id: c.id, label: `${c.avatar.emoji} ${c.name}` }))
  const labelOf = (list: { id: string; label: string }[], id: string) => list.find((o) => o.id === id)?.label ?? id

  const seal = () => {
    if (!culprit || !method || !motive || !keyClue) {
      setWarn(true)
      return
    }
    setWarn(false)
    if (!armed) {
      setArmed(true)
      window.setTimeout(() => setArmed(false), 4000)
      return
    }
    sealVerdict(ownerId, { culpritId: culprit, methodId: method, motiveId: motive, keyClueId: keyClue })
    setArmed(false)
  }

  return (
    <AppShell session={session}>
      <div className="w-full max-w-md md:max-w-xl mx-auto space-y-6">
        <div>
          <h1 className="font-editorial text-4xl font-extrabold">{ES.verdict.title}</h1>
          <p className="font-mono text-[11px] uppercase tracking-widest text-evidencia font-semibold mt-1">
            {ES.verdict.viewerLabel}: {ownerLabel(session, ownerId)}
          </p>
        </div>

        {mine ? (
          <Card className="border-2 border-ok bg-ok/10 space-y-2">
            <p className="stamp stamp-ok stamp-slam text-sm">✔ {ES.verdict.sealed}</p>
            <p className="text-sm">
              <b>{ES.verdict.culprit}:</b> {labelOf(culpritOptions, mine.culpritId)}
            </p>
            <p className="text-sm">
              <b>{ES.verdict.method}:</b> {labelOf(opts.methods, mine.methodId)}
            </p>
            <p className="text-sm">
              <b>{ES.verdict.motive}:</b> {labelOf(opts.motives, mine.motiveId)}
            </p>
            <p className="text-sm">
              <b>{ES.verdict.keyClue}:</b> {labelOf(clueOptions, mine.keyClueId)}
            </p>
          </Card>
        ) : (
          <div className="space-y-4 md:space-y-5">
            <Field label={`1 · ${ES.verdict.culprit}`} value={culprit} onChange={setCulprit} options={culpritOptions} />
            <Field label={`2 · ${ES.verdict.method}`} value={method} onChange={setMethod} options={opts.methods} />
            <Field label={`3 · ${ES.verdict.motive}`} value={motive} onChange={setMotive} options={opts.motives} />
            <Field label={`4 · ${ES.verdict.keyClue}`} value={keyClue} onChange={setKeyClue} options={clueOptions} />
            {warn && <p className="text-sm text-sello font-semibold">{ES.verdict.incomplete}</p>}
            {armed && <p className="text-sm font-semibold bg-resaltador/60 border-2 border-tinta rounded-lg p-2 anim-fade">{ES.verdict.confirmSeal}</p>}
            <Btn className="w-full" onClick={seal}>
              {armed ? `⚠ ${ES.verdict.seal}` : ES.verdict.seal}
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
              {ES.verdict.reveal}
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
