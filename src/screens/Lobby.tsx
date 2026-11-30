import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { AppShell } from '../components/AppShell'
import { Btn, Card, Label } from '../components/ui'
import type { MysteryCase } from '../core/caseTypes'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/gameStore'

export function Lobby({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const addPlayer = useGame((s) => s.addPlayer)
  const addDemoPlayers = useGame((s) => s.addDemoPlayers)
  const removePlayer = useGame((s) => s.removePlayer)
  const startGame = useGame((s) => s.startGame)

  const [nick, setNick] = useState('')
  const [manual, setManual] = useState(false)
  const [choices, setChoices] = useState<Record<string, string>>({})

  const { min, max } = caseData.meta.players
  const count = session.players.length
  const link = `${window.location.origin}${window.location.pathname}?sala=${session.roomCode}`
  const takenByOthers = (playerId: string) =>
    Object.entries(choices)
      .filter(([pid, cid]) => pid !== playerId && cid)
      .map(([, cid]) => cid)

  const add = () => {
    addPlayer(nick)
    setNick('')
  }

  return (
    <AppShell session={session}>
      <div className="space-y-5 max-w-md mx-auto">
        <div>
          <h1 className="font-editorial text-3xl leading-tight">{caseData.meta.title}</h1>
          {caseData.meta.fileNumber && <p className="font-mono text-xs text-evidencia mt-1">{caseData.meta.fileNumber}</p>}
          <p className="text-sm text-white/70 mt-2">{caseData.meta.tagline}</p>
        </div>

        <Card className="flex items-center gap-4">
          <div className="bg-white p-2 rounded shrink-0">
            <QRCodeSVG value={link} size={92} />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-widest text-white/50">{ES.lobby.room}</p>
            <p className="font-mono text-4xl tracking-[0.25em] text-evidencia">{session.roomCode}</p>
            <p className="font-mono text-[10px] text-white/50 mt-1">
              Modo {session.mode} · {count}/{max} {ES.lobby.players}
            </p>
          </div>
        </Card>

        <div>
          <Label>{ES.lobby.players}</Label>
          <ul className="space-y-2">
            {session.players.map((p) => (
              <li key={p.id} className="bg-papel border border-white/10 rounded p-2 flex items-center gap-2">
                <span className="flex-1 min-w-0 truncate">
                  ● {p.nick}
                  {p.isHost && <span className="font-mono text-[10px] text-evidencia ml-2 uppercase">{ES.lobby.host}</span>}
                </span>
                {session.mode === 'A' && manual && (
                  <select
                    value={choices[p.id] ?? ''}
                    onChange={(e) => setChoices({ ...choices, [p.id]: e.target.value })}
                    className="bg-fondo border border-white/15 rounded px-1 py-1 text-xs max-w-[9.5rem]"
                  >
                    <option value="">{ES.lobby.unassigned}</option>
                    {caseData.characters.map((c) => (
                      <option key={c.id} value={c.id} disabled={takenByOthers(p.id).includes(c.id)}>
                        {c.avatar.emoji} {c.name}
                      </option>
                    ))}
                  </select>
                )}
                {!p.isHost && (
                  <button className="font-mono text-[10px] text-white/40 uppercase" onClick={() => removePlayer(p.id)}>
                    {ES.lobby.remove}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex gap-2 mt-3">
            <input
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') add()
              }}
              placeholder={ES.lobby.nickPlaceholder}
              className="flex-1 min-w-0 bg-papel border border-white/15 rounded px-3 py-2"
            />
            <Btn variant="ghost" disabled={!nick.trim() || count >= max} onClick={add}>
              {ES.lobby.addPlayer}
            </Btn>
          </div>
          <Btn variant="quiet" className="w-full mt-2" disabled={count >= min} onClick={addDemoPlayers}>
            {ES.lobby.addDemo}
          </Btn>
        </div>

        {session.mode === 'A' && (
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
            {count < caseData.characters.length && <p className="text-xs text-white/60 mt-2">{ES.lobby.fewPlayers}</p>}
          </div>
        )}
        {session.mode === 'B' && (
          <p className="text-xs text-white/60">{session.teamsEnabled ? ES.lobby.teamsInfo : ES.lobby.soloInfo}</p>
        )}

        <details className="bg-papel border border-white/10 rounded-lg p-3">
          <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-widest text-evidencia">
            {ES.lobby.intro}
          </summary>
          <p className="text-sm leading-relaxed mt-3 whitespace-pre-line">{caseData.meta.intro}</p>
        </details>

        <p className="text-xs text-white/60">{count < 3 ? ES.lobby.needPlayers : ES.lobby.recommended}</p>
        <Btn className="w-full" disabled={count < 3} onClick={() => startGame(manual ? choices : {})}>
          {ES.lobby.start}
        </Btn>
      </div>
    </AppShell>
  )
}
