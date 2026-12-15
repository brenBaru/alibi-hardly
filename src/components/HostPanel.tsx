import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Btn, Label, Sheet } from './ui'
import { RoundTimer } from './RoundTimer'
import { StageMinutes } from './StageMinutes'
import { publicBundle } from '../core/antispoiler'
import type { MysteryCase } from '../core/caseTypes'
import { roundNumberOf, sortedStages } from '../core/gameLogic'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'

const sectionTitle = (n: 1 | 2 | 3) => (n === 1 ? ES.rounds.r1_alibis : n === 2 ? ES.rounds.r2_evidence : ES.rounds.r3_accusation)

/** Pantalla limpia para la tele. Solo usa datos que ya ven todos los jugadores (nada de secretos). */
export function Proyector({ session, caseData, onClose }: { session: Session; caseData: MysteryCase; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const link = `${window.location.origin}${window.location.pathname}?sala=${session.roomCode}`
  const n = roundNumberOf(session.phase)
  const free = caseData.kind === 'free' ? caseData.free : undefined
  const freeStage = free && session.phase === 'play' ? free.stages[session.stageIndex] : undefined
  const round = caseData.rounds.find((r) => r.number === n)
  const stage = freeStage ?? (session.phase === 'investigation' ? sortedStages(caseData)[session.stageIndex] : undefined)
  const pub = useMemo(() => publicBundle(caseData, session), [caseData, session])
  const inLobby = session.phase === 'lobby'

  return (
    <div className="fixed inset-0 z-[60] bg-fondo overflow-y-auto p-6 md:p-10" data-testid="proyector">
      <button
        className="fixed top-4 right-4 font-mono text-xs uppercase tracking-widest border-2 border-tinta/40 rounded px-3 py-2 bg-papel/80 hover:bg-tinta/10"
        onClick={onClose}
      >
        {ES.host.projectorClose} ✕
      </button>

      <p className="font-mono text-sm uppercase tracking-[0.3em] text-evidencia font-semibold text-center">{caseData.meta.title}</p>

      {inLobby ? (
        <div className="mt-8 flex flex-col items-center gap-6 text-center">
          <p className="font-mono text-sm uppercase tracking-widest text-tinta/70">{ES.host.scanToJoin}</p>
          <div className="bg-white p-4 rounded-xl border-4 border-tinta">
            <QRCodeSVG value={link} size={280} />
          </div>
          <p className="font-mono text-xs uppercase tracking-widest text-tinta/60">{ES.host.roomCode}</p>
          <p className="font-mono text-7xl md:text-8xl font-semibold tracking-[0.25em] text-sello">{session.roomCode}</p>
          <p className="font-mono text-sm text-tinta/70">
            {session.players.length} {ES.host.playersIn}
          </p>
          <ul className="flex flex-wrap justify-center gap-2 max-w-3xl">
            {session.players.map((p) => (
              <li key={p.id} className="card px-3 py-1.5 text-lg">
                {p.nick}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-8 max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="font-editorial text-4xl md:text-6xl font-extrabold leading-tight">
              {n > 0 && !free ? sectionTitle(n as 1 | 2 | 3) : stage?.title ?? (session.phase === 'verdict' ? ES.rol.ballotTitle : '')}
            </h1>
            {(n > 0 || !!freeStage) && (
              <div>
                <RoundTimer endsAt={session.roundEndsAt} pausedLeftMs={session.pausedLeftMs} big />
              </div>
            )}
            {stage?.briefing && <p className="text-xl md:text-2xl leading-snug text-tinta/85">{stage.briefing}</p>}
          </div>

          {(round ?? freeStage) && (
            <ul className="space-y-3 text-xl md:text-2xl">
              {(round?.prompts ?? freeStage?.prompts ?? []).map((p, i) => (
                <li key={i} className="flex gap-3">
                  <span className="text-sello font-bold">▸</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          )}

          <div>
            <Label>{ES.host.cluesOut}</Label>
            {pub.clues.length === 0 && pub.documents.length === 0 ? (
              <p className="text-tinta/60">{ES.host.noClues}</p>
            ) : (
              <ul className="grid md:grid-cols-2 gap-3">
                {pub.clues.map((c) => (
                  <li key={c.id} className="card p-3">
                    <p className="font-semibold text-lg">🔎 {c.title}</p>
                    <p className="text-base text-tinta/80 mt-1">{c.text}</p>
                  </li>
                ))}
                {pub.documents.map((d) => (
                  <li key={d.id} className="card p-3">
                    <p className="font-semibold text-lg">📄 {d.title}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** Botón + panel con las herramientas del anfitrión. Solo se muestra al anfitrión. */
export function HostPanel({ session }: { session: Session }) {
  const role = useGame((s) => s.role)
  const caseData = useGame((s) => s.caseData)
  const pauseTimer = useGame((s) => s.pauseTimer)
  const resumeTimer = useGame((s) => s.resumeTimer)
  const extendTimer = useGame((s) => s.extendTimer)
  const reassign = useGame((s) => s.reassignCharacter)
  const [open, setOpen] = useState(false)
  const [projector, setProjector] = useState(false)

  if (role !== 'host' || !caseData) return null

  const started = session.phase !== 'lobby'
  const canReassign = session.mode === 'A' && started && session.phase !== 'verdict' && session.phase !== 'reveal'
  const hasTimer = !!session.roundEndsAt
  const paused = session.pausedLeftMs !== undefined
  const holder = (characterId: string) => session.players.find((p) => p.characterId === characterId)

  return (
    <>
      <button
        data-testid="host-panel-btn"
        className="order-3 lg:order-none min-h-[36px] px-3 font-mono text-[11px] uppercase rounded border-2 border-tinta bg-resaltador hover:bg-resaltador/70 transition active:scale-95"
        onClick={() => setOpen(true)}
      >
        🎛️ {ES.host.open}
      </button>

      {createPortal(
        <>
      <Sheet open={open} onClose={() => setOpen(false)} title={ES.host.panel}>
        <div className="space-y-6">
          <section>
            <Label>{ES.host.timer}</Label>
            {hasTimer ? (
              <div className="space-y-3">
                <RoundTimer endsAt={session.roundEndsAt} pausedLeftMs={session.pausedLeftMs} />
                <div className="flex flex-wrap gap-2">
                  {paused ? (
                    <Btn onClick={resumeTimer}>▶ {ES.host.resume}</Btn>
                  ) : (
                    <Btn variant="ghost" onClick={pauseTimer}>⏸ {ES.host.pause}</Btn>
                  )}
                  <Btn variant="ghost" onClick={() => extendTimer(60000)}>{ES.host.plus1}</Btn>
                  <Btn variant="ghost" onClick={() => extendTimer(300000)}>{ES.host.plus5}</Btn>
                </div>
              </div>
            ) : (
              <p className="text-sm text-tinta/70">{ES.host.noTimer}</p>
            )}
          </section>

          {caseData.kind === 'free' && <StageMinutes session={session} caseData={caseData} />}

          <section>
            <Label>{ES.host.projector}</Label>
            <p className="text-sm text-tinta/75 mb-3">{ES.host.projectorHelp}</p>
            <Btn
              onClick={() => {
                setOpen(false)
                setProjector(true)
              }}
            >
              📺 {ES.host.projectorOpen}
            </Btn>
          </section>

          <section>
            <Label>{ES.host.characters}</Label>
            {session.mode !== 'A' ? (
              <p className="text-sm text-tinta/70">{ES.host.onlyModeA}</p>
            ) : !canReassign ? (
              <p className="text-sm text-tinta/70">{ES.host.notYet}</p>
            ) : (
              <>
                <p className="text-sm text-tinta/75 mb-3">{ES.host.charactersHelp}</p>
                <ul className="space-y-2">
                  {session.players.map((p) => {
                    const sealed = session.sealedOwnerIds.includes(p.id)
                    return (
                      <li key={p.id} className="card p-2.5 flex items-center gap-2">
                        <span className="flex-1 min-w-0 truncate">
                          {p.nick}
                          {sealed && <span className="block font-mono text-[10px] text-tinta/60 uppercase">{ES.host.sealedNote}</span>}
                        </span>
                        <select
                          aria-label={`${ES.host.characters}: ${p.nick}`}
                          disabled={sealed}
                          value={p.characterId ?? ''}
                          onChange={(e) => e.target.value && reassign(p.id, e.target.value)}
                          className="field field-sm max-w-[11rem] text-xs"
                        >
                          {!p.characterId && <option value="">—</option>}
                          {caseData.characters.map((c) => {
                            const h = holder(c.id)
                            return (
                              <option key={c.id} value={c.id} disabled={!!h && session.sealedOwnerIds.includes(h.id) && h.id !== p.id}>
                                {c.avatar.emoji} {c.name}
                                {h && h.id !== p.id ? ` · ${h.nick}` : ''}
                              </option>
                            )
                          })}
                        </select>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </section>

          <Btn variant="ghost" className="w-full" onClick={() => setOpen(false)}>
            {ES.common.close}
          </Btn>
        </div>
      </Sheet>

      {projector && <Proyector session={session} caseData={caseData} onClose={() => setProjector(false)} />}
        </>,
        document.body,
      )}
    </>
  )
}
