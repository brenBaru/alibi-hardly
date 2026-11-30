import { useMemo, useState } from 'react'
import { AppShell, NavButton } from '../components/AppShell'
import { Cronograma } from '../components/Cronograma'
import { Libreta } from '../components/Libreta'
import { PistasPanel } from '../components/PistasPanel'
import { Card, Chip, Label, Sheet, Tabs } from '../components/ui'
import type { MysteryCase } from '../core/caseTypes'
import { ownerOf, roundNumberOf, visibleClues } from '../core/gameLogic'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/gameStore'
import { RoundBar } from './Ronda'

type Tab = 'me' | 'schedule' | 'seen' | 'objectives'

export function Dossier({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const [tab, setTab] = useState<Tab>('me')
  const [view, setView] = useState<'dossier' | 'clues'>('dossier')
  const [notebookOpen, setNotebookOpen] = useState(false)

  const shareClue = useGame((s) => s.shareClue)
  const toggleObjective = useGame((s) => s.toggleObjective)
  const done = useGame((s) => s.objectivesDone)

  const viewer = session.players.find((p) => p.id === session.viewerId) ?? session.players[0]
  const character = caseData.characters.find((c) => c.id === viewer.characterId)
  const ownerId = ownerOf(session, viewer)
  const clues = useMemo(() => visibleClues(caseData, session, viewer), [caseData, session, viewer])
  const round = caseData.rounds.find((r) => r.number === roundNumberOf(session.phase))
  const canStamp = !!round && round.allowedActions.includes('stamp_liar')
  const loc = (id: string) => caseData.locations.find((l) => l.id === id)
  const nameOf = (id: string) => caseData.characters.find((c) => c.id === id)?.name ?? id

  const nav = (
    <>
      <NavButton label={ES.dossier.title.split(' ')[0]} icon="📁" active={view === 'dossier'} onClick={() => setView('dossier')} />
      <NavButton label={ES.dossier.clues} icon="🔎" active={view === 'clues'} badge={clues.length} onClick={() => setView('clues')} />
      <NavButton label={ES.dossier.notebook} icon="📓" onClick={() => setNotebookOpen(true)} />
    </>
  )

  return (
    <AppShell session={session} nav={nav}>
      <div className="max-w-md mx-auto">
        <RoundBar session={session} caseData={caseData} viewer={viewer} />

        {view === 'clues' && (
          <PistasPanel
            clues={clues}
            locations={caseData.locations}
            sharedClueIds={session.sharedClueIds}
            onShare={shareClue}
          />
        )}

        {view === 'dossier' && !character && <p className="text-white/70">{ES.dossier.noCharacter}</p>}

        {view === 'dossier' && character && (
          <>
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-3xl"
                style={{ background: `${character.avatar.color}33` }}
              >
                {character.avatar.emoji}
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-sello">{ES.dossier.title}</p>
                <h1 className="font-editorial text-2xl leading-tight">{character.name}</h1>
                <p className="font-mono text-[11px] uppercase text-evidencia">{character.role}</p>
              </div>
            </div>

            <Tabs<Tab>
              value={tab}
              onChange={setTab}
              tabs={[
                { key: 'me', label: ES.dossier.me },
                { key: 'schedule', label: ES.dossier.schedule },
                { key: 'seen', label: ES.dossier.seen },
                { key: 'objectives', label: ES.dossier.objectives },
              ]}
            />

            {tab === 'me' && (
              <div className="space-y-4">
                <Card className="border-sello/50">
                  <Label>{ES.dossier.secret}</Label>
                  <p className="text-sm leading-relaxed">{character.dossier.secretIdentity}</p>
                </Card>
                <Card>
                  <Label>{ES.dossier.bio}</Label>
                  <p className="text-sm leading-relaxed text-white/80">{character.publicBio}</p>
                </Card>
              </div>
            )}

            {tab === 'schedule' && (
              <Cronograma
                statements={character.dossier.schedule}
                locations={caseData.locations}
                start={caseData.meta.timeframe.start}
                end={caseData.meta.timeframe.end}
                showTruth
              />
            )}

            {tab === 'seen' && (
              <ul className="space-y-3">
                {character.dossier.observations.length === 0 && (
                  <li className="text-sm text-white/60">{ES.dossier.nothingSeen}</li>
                )}
                {character.dossier.observations.map((o) => (
                  <li key={o.id} className="bg-papel border border-white/10 rounded-lg p-3">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs text-evidencia">{o.time}</span>
                      <Chip>
                        {loc(o.locationId)?.icon} {loc(o.locationId)?.name}
                      </Chip>
                      <Chip>{nameOf(o.aboutCharacterId)}</Chip>
                    </div>
                    <p className="text-sm leading-snug">{o.text}</p>
                  </li>
                ))}
              </ul>
            )}

            {tab === 'objectives' && (
              <ul className="space-y-3">
                {character.dossier.objectives.map((o) => {
                  const checked = (done[viewer.id] ?? []).includes(o.id)
                  return (
                    <li key={o.id} className={`bg-papel border rounded-lg p-3 ${checked ? 'border-evidencia' : 'border-white/10'}`}>
                      <p className="text-sm leading-snug">{o.text}</p>
                      {o.successCondition && <p className="text-xs text-white/50 mt-1">{o.successCondition}</p>}
                      <div className="flex items-center justify-between mt-3">
                        <span className="font-mono text-xs text-evidencia">
                          {o.points} {ES.dossier.points}
                        </span>
                        <button
                          onClick={() => toggleObjective(viewer.id, o.id)}
                          className={`font-mono text-xs uppercase px-3 py-1 rounded border ${
                            checked ? 'border-evidencia text-evidencia' : 'border-white/20 text-white/60'
                          }`}
                        >
                          {checked ? '✔' : '○'} {ES.dossier.markDone}
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </div>

      <Sheet open={notebookOpen} onClose={() => setNotebookOpen(false)} title={ES.notebook.title}>
        <Libreta caseData={caseData} ownerId={ownerId} excludeCharacterId={character?.id} canStamp={canStamp} />
      </Sheet>
    </AppShell>
  )
}
