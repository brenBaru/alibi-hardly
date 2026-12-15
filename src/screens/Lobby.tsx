import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { StageMinutes } from '../components/StageMinutes'
import { bestCast, castIsClean, castReport } from '../core/cast'
import { matchByRealName } from '../core/freeCase'
import { AppShell } from '../components/AppShell'
import { Btn, Card, Label, Page } from '../components/ui'
import type { MysteryCase } from '../core/caseTypes'
import { DEBUG } from '../core/debug'
import type { Session } from '../core/types'
import { playerCap } from '../core/validateCase.js'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'
import { useViewer } from '../state/useViewer'

function CastPanel({ caseData, count, forced }: { caseData: MysteryCase; count: number; forced: string[] }) {
  const total = caseData.characters.length
  const cast = bestCast(caseData, Math.min(count, total), forced)
  const rep = castReport(caseData, cast)
  const clean = castIsClean(rep)
  if (count >= total && clean && rep.lostClues.length === 0) return null
  const fill = (t: string, v: Record<string, string>) => Object.entries(v).reduce((a, [k, x]) => a.replace(`{${k}}`, x), t)
  return (
    <div role="status" className={`mt-3 rounded-lg border-2 p-3 text-sm space-y-1.5 ${clean ? 'border-ok bg-ok/10' : 'border-sello bg-sello/10'}`}>
      <p className="font-mono text-[11px] font-semibold uppercase tracking-widest">{ES.rol.castTitle}</p>
      {count < total && (
        <p>
          {fill(ES.rol.castPlaying, { n: String(count), t: String(total) })} {rep.out.length > 0 && fill(ES.rol.castOut, { names: rep.out.join(', ') })}
        </p>
      )}
      {clean ? (
        <p>✔ {ES.rol.castClean}</p>
      ) : (
        <>
          {rep.brokenGroups.map((g) => (
            <p key={g.id}>⚠ {fill(ES.rol.castBrokenGroup, { name: g.name, missing: g.missing.join(', '), present: g.present.join(', ') })}</p>
          ))}
          {rep.missingAnswers.map((a, i) => (
            <p key={i}>⚠ {fill(ES.rol.castMissingAnswer, { name: a.name, q: a.question })}</p>
          ))}
          <p className="text-xs text-tinta/75">{ES.rol.castHelp}</p>
        </>
      )}
      {rep.lostClues.length > 0 && <p className="text-xs text-tinta/75">{fill(ES.rol.castLost, { n: String(rep.lostClues.length), names: rep.lostClues.join(', ') })}</p>}
    </div>
  )
}

export function Lobby({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const addPlayer = useGame((s) => s.addPlayer)
  const addDemoPlayers = useGame((s) => s.addDemoPlayers)
  const removePlayer = useGame((s) => s.removePlayer)
  const startGame = useGame((s) => s.startGame)
  const presence = useGame((s) => s.presence)
  const role = useGame((s) => s.role)
  const viewer = useViewer(session)
  const isHost = role === 'host'
  const [copied, setCopied] = useState(false)

  const [nick, setNick] = useState('')
  const [manual, setManual] = useState(false)
  const [choices, setChoices] = useState<Record<string, string>>({})

  const isRol = caseData.kind === 'free'
  const auto = isRol ? matchByRealName(session.players, caseData.characters) : {}
  const { min } = caseData.meta.players
  const max = playerCap(caseData, session.mode)
  const count = session.players.length
  const link = `${window.location.origin}${window.location.pathname}?sala=${session.roomCode}`
  const takenByOthers = (playerId: string) =>
    Object.entries({ ...auto, ...choices })
      .filter(([pid, cid]) => pid !== playerId && cid)
      .map(([, cid]) => cid)

  const copyLink = () => {
    void navigator.clipboard?.writeText(link).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    })
  }

  const add = () => {
    addPlayer(nick)
    setNick('')
  }

  return (
    <AppShell session={session}>
      <Page className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-12 lg:items-start">
        <div className="space-y-6">
        <div>
          <h1 className="font-editorial text-3xl md:text-4xl font-extrabold leading-tight">{caseData.meta.title}</h1>
          {caseData.meta.fileNumber && <p className="font-mono text-xs text-evidencia font-semibold mt-1">{caseData.meta.fileNumber}</p>}
          <p className="text-sm text-tinta/75 mt-2">{caseData.meta.tagline}</p>
        </div>

        <Card className="flex items-center gap-4 card-taped">
          <div className="bg-white p-2 rounded border-2 border-tinta shrink-0">
            <QRCodeSVG value={link} size={92} />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest text-tinta/60">{ES.lobby.room}</p>
            <p className="font-mono text-4xl font-semibold tracking-[0.25em] text-sello">{session.roomCode}</p>
            <p className="font-mono text-[10px] text-tinta/60 mt-1">
              Modo {session.mode} · {count}/{max} {ES.lobby.players}
            </p>
            {isHost && (
              <button
                className="font-mono text-[10px] uppercase tracking-wider text-evidencia underline underline-offset-4 mt-2 hover:text-sello transition"
                onClick={copyLink}
              >
                {copied ? ES.lobby.copied : ES.lobby.copyLink}
              </button>
            )}
          </div>
        </Card>

        <div>
          <Label>{ES.lobby.players}</Label>
          <ul className="space-y-2">
            {session.players.map((p) => (
              <li key={p.id} className="card p-2.5 flex items-center gap-2">
                <span className="flex-1 min-w-0 truncate">
                  <span
                    title={presence.includes(p.id) ? ES.lobby.online : ES.lobby.offlineP}
                    className={presence.includes(p.id) ? 'text-ok' : 'text-tinta/30'}
                  >
                    ●
                  </span>{' '}
                  {p.nick}
                  {p.id === viewer.id && <span className="font-mono text-[10px] text-tinta/60 ml-2 uppercase">({ES.lobby.you})</span>}
                  {p.isHost && <span className="font-mono text-[10px] text-evidencia ml-2 uppercase">{ES.lobby.host}</span>}
                  {isHost && isRol && (choices[p.id] ?? auto[p.id]) && (
                    <span className="block font-mono text-[10px] text-tinta/60">→ {caseData.characters.find((c) => c.id === (choices[p.id] ?? auto[p.id]))?.name}</span>
                  )}
                </span>
                {isHost && session.mode === 'A' && manual && (
                  <select
                    value={choices[p.id] ?? auto[p.id] ?? ''}
                    onChange={(e) => setChoices({ ...choices, [p.id]: e.target.value })}
                    className="field field-sm max-w-[10rem] text-xs"
                  >
                    <option value="">{ES.lobby.unassigned}</option>
                    {caseData.characters.map((c) => (
                      <option key={c.id} value={c.id} disabled={takenByOthers(p.id).includes(c.id)}>
                        {c.avatar.emoji} {c.name} · {c.role}
                      </option>
                    ))}
                  </select>
                )}
                {isHost && !p.isHost && (
                  <button className="font-mono text-[10px] text-tinta/60 uppercase px-2 py-2 rounded hover:bg-sello/10 hover:text-sello transition active:scale-95" onClick={() => removePlayer(p.id)}>
                    {ES.lobby.remove}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {isHost && DEBUG && (
            <div className="mt-3">
              <Label>{ES.lobby.testTools}</Label>
          <div className="flex gap-2">
            <input
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') add()
              }}
              placeholder={ES.lobby.nickPlaceholder}
              className="field flex-1 min-w-0"
            />
            <Btn variant="ghost" disabled={!nick.trim() || count >= max} onClick={add}>
              {ES.lobby.addPlayer}
            </Btn>
          </div>
          <Btn variant="quiet" className="w-full mt-3" disabled={count >= min} onClick={addDemoPlayers}>
            {ES.lobby.addDemo}
          </Btn>
            </div>
          )}
        </div>
        </div>

        <div className="space-y-6">

        {isHost && isRol && <StageMinutes session={session} caseData={caseData} />}

        {isHost && session.mode === 'A' && (
          <div>
            <Label>{ES.lobby.assignment}</Label>
            <div className="flex gap-2">
              <Btn variant={manual ? 'quiet' : 'ghost'} className="flex-1" onClick={() => setManual(false)}>
                {ES.lobby.random}
              </Btn>
              <Btn variant={manual ? 'ghost' : 'quiet'} className="flex-1" onClick={() => setManual(true)}>
                {ES.lobby.choose}
              </Btn>
            </div>
            {count < caseData.characters.length && <p className="text-xs text-tinta/65 mt-2">{ES.lobby.fewPlayers}</p>}
            {isRol && <CastPanel caseData={caseData} count={count} forced={Object.values({ ...auto, ...(manual ? choices : {}) }).filter((x): x is string => !!x)} />}
            {isRol && Object.keys(auto).length > 0 && <p className="text-xs text-tinta/65 mt-2">{ES.rol.autoAssigned}</p>}
            {manual && (
              <p className="text-xs text-tinta/65 mt-2">
                {ES.lobby.assignedCount.replace('{n}', String(Object.values(choices).filter(Boolean).length)).replace('{t}', String(count))}
              </p>
            )}
          </div>
        )}
        {session.mode === 'B' && (
          <p className="text-xs text-tinta/65">{session.teamsEnabled ? ES.lobby.teamsInfo : ES.lobby.soloInfo}</p>
        )}

        <details className="card p-3">
          <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-evidencia hover:text-sello transition">
            {ES.lobby.intro}
          </summary>
          <p className="text-sm leading-relaxed mt-3 whitespace-pre-line">{caseData.meta.intro}</p>
        </details>

        {isHost ? (
          <>
            <p className="text-xs text-tinta/65">{count < 3 ? ES.lobby.needPlayers : ES.lobby.recommended}</p>
            <Btn className="w-full" disabled={count < 3} onClick={() => startGame(manual ? choices : {})}>
              {ES.lobby.start}
            </Btn>
          </>
        ) : (
          <Card className="bg-resaltador/40 border-2 border-tinta space-y-1">
            <p className="font-semibold">{ES.lobby.guestWaiting}</p>
            <p className="text-xs text-tinta/75">{isRol ? ES.rol.typeHelp : session.mode === 'A' ? ES.lobby.guestInfoA : ES.lobby.guestInfoB}</p>
          </Card>
        )}
        </div>
      </Page>
    </AppShell>
  )
}
