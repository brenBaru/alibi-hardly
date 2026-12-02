import { useMemo, useState } from 'react'
import { AppShell, NavButton } from '../components/AppShell'
import { Cronograma } from '../components/Cronograma'
import { Foto } from '../components/FichaSospechoso'
import { Libreta } from '../components/Libreta'
import { PistasPanel } from '../components/PistasPanel'
import { RondaIntro } from '../components/RondaIntro'
import { Secreto } from '../components/Secreto'
import { Card, Chip, Label, Page, Sheet, Tabs } from '../components/ui'
import type { MysteryCase } from '../core/caseTypes'
import { ownerOf, roundNumberOf, visibleClues } from '../core/gameLogic'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/gameStore'
import { ROUND_TITLES, RoundBar } from './Ronda'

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
  const roundNumber = roundNumberOf(session.phase)
  const round = caseData.rounds.find((r) => r.number === roundNumber)
  const canStamp = !!round && round.allowedActions.includes('stamp_liar')
  const loc = (id: string) => caseData.locations.find((l) => l.id === id)
  const nameOf = (id: string) => caseData.characters.find((c) => c.id === id)?.name ?? id

  const nav = (
    <>
      <NavButton
        label={ES.dossier.title.split(' ')[0]}
        icon="📁"
        active={view === 'dossier'}
        mobileOnly
        onClick={() => setView('dossier')}
      />
      <NavButton
        label={ES.dossier.clues}
        icon="🔎"
        active={view === 'clues'}
        badge={clues.length}
        mobileOnly
        onClick={() => setView('clues')}
      />
      <NavButton label={ES.dossier.notebook} icon="📓" onClick={() => setNotebookOpen(true)} />
    </>
  )

  return (
    <AppShell session={session} nav={nav}>
      {roundNumber > 0 && <RondaIntro title={ROUND_TITLES[roundNumber as 1 | 2 | 3]} />}
      <Page>
        <RoundBar session={session} caseData={caseData} viewer={viewer} />

        <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-10 lg:items-start">
          <section className={view === 'clues' ? 'hidden lg:block' : ''}>
            {!character && <p className="text-tinta/75">{ES.dossier.noCharacter}</p>}

            {character && (
              <>
                <div className="flex items-center gap-4 mb-5">
                  <Foto character={character} size={76} />
                  <div>
                    <p className="stamp text-[10px]">{ES.dossier.title}</p>
                    <h1 className="font-editorial text-2xl md:text-3xl font-extrabold leading-tight mt-2">{character.name}</h1>
                    <p className="font-mono text-[11px] uppercase text-evidencia font-semibold">{character.role}</p>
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
                  <div className="space-y-5">
                    <Card className="border-sello/60 border-2 card-taped pt-6">
                      <Label>{ES.dossier.secret}</Label>
                      <Secreto>
                        <p className="text-[0.95rem] leading-relaxed">{character.dossier.secretIdentity}</p>
                      </Secreto>
                    </Card>
                    <Card>
                      <Label>{ES.dossier.bio}</Label>
                      <p className="text-[0.95rem] leading-relaxed text-tinta/85">{character.publicBio}</p>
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
                      <li className="text-sm text-tinta/65">{ES.dossier.nothingSeen}</li>
                    )}
                    {character.dossier.observations.map((o) => (
                      <li key={o.id} className="card card-hover p-3">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="font-mono text-sm font-semibold text-evidencia">{o.time}</span>
                          <Chip>
                            {loc(o.locationId)?.icon} {loc(o.locationId)?.name}
                          </Chip>
                          <Chip>{nameOf(o.aboutCharacterId)}</Chip>
                        </div>
                        <p className="text-[0.95rem] leading-snug">{o.text}</p>
                      </li>
                    ))}
                  </ul>
                )}

                {tab === 'objectives' && (
                  <ul className="space-y-3">
                    {character.dossier.objectives.map((o) => {
                      const checked = (done[viewer.id] ?? []).includes(o.id)
                      return (
                        <li key={o.id} className={`card p-3 ${checked ? 'border-ok border-2 bg-ok/10' : ''}`}>
                          <p className="text-[0.95rem] leading-snug">{o.text}</p>
                          {o.successCondition && <p className="text-xs text-tinta/60 mt-1">{o.successCondition}</p>}
                          <div className="flex items-center justify-between mt-3">
                            <span className="font-mono text-xs font-semibold text-evidencia">
                              {o.points} {ES.dossier.points}
                            </span>
                            <button
                              onClick={() => toggleObjective(viewer.id, o.id)}
                              aria-pressed={checked}
                              className={`chip-btn ${checked ? 'bg-ok text-papel' : 'bg-papel text-tinta/70 hover:bg-tinta/5'}`}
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
          </section>

          <section className={view === 'dossier' ? 'hidden lg:block' : ''}>
            <Label>
              {ES.dossier.clues} · {clues.length}
            </Label>
            <PistasPanel
              clues={clues}
              locations={caseData.locations}
              sharedClueIds={session.sharedClueIds}
              onShare={shareClue}
            />
          </section>
        </div>
      </Page>

      <Sheet open={notebookOpen} onClose={() => setNotebookOpen(false)} title={ES.notebook.title}>
        <Libreta caseData={caseData} ownerId={ownerId} excludeCharacterId={character?.id} canStamp={canStamp} />
      </Sheet>
    </AppShell>
  )
}
