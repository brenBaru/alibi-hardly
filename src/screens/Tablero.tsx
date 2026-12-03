import { useMemo, useState } from 'react'
import { AppShell, NavButton } from '../components/AppShell'
import { LocationLegend, TimelineStrip } from '../components/Cronograma'
import { DocumentoView } from '../components/DocumentoView'
import { FichaSospechoso } from '../components/FichaSospechoso'
import { Cronograma } from '../components/Cronograma'
import { Libreta } from '../components/Libreta'
import { PistasPanel } from '../components/PistasPanel'
import { Btn, Card, Label, Page, Sheet } from '../components/ui'
import type { MysteryCase } from '../core/caseTypes'
import { ownerOf, sortedStages, visibleClues, visibleDocuments } from '../core/gameLogic'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { emptyNotebook } from '../state/gameStore'
import { useGame } from '../state/useGame'
import { useViewer } from '../state/useViewer'

type Tab = 'suspects' | 'timeline' | 'documents' | 'clues'

export function Tablero({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const [tab, setTab] = useState<Tab>('suspects')
  const [notebookOpen, setNotebookOpen] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  const advance = useGame((s) => s.advance)
  const setMark = useGame((s) => s.setMark)
  const toggleLiarStamp = useGame((s) => s.toggleLiarStamp)

  const viewer = useViewer(session)
  const ownerId = ownerOf(session, viewer)
  const stored = useGame((s) => s.notebooks[ownerId])
  const nb = stored ?? emptyNotebook()
  const stamped = nb.liarStamps.map((s) => s.statementId)

  const stages = sortedStages(caseData)
  const stage = stages[session.stageIndex]
  const isLast = session.stageIndex >= stages.length - 1
  const clues = useMemo(() => visibleClues(caseData, session, viewer), [caseData, session, viewer])
  const docs = useMemo(() => visibleDocuments(caseData, session), [caseData, session])
  const publicClaims = (id: string) =>
    (caseData.characters.find((c) => c.id === id)?.dossier.schedule ?? []).filter((s) => s.isPublic !== false)

  const nav = (
    <>
      <NavButton label={ES.board.suspects} icon="🕵️" active={tab === 'suspects'} onClick={() => setTab('suspects')} />
      <NavButton label={ES.board.timeline} icon="🕒" active={tab === 'timeline'} onClick={() => setTab('timeline')} />
      <NavButton label={ES.board.documents} icon="📄" active={tab === 'documents'} badge={docs.length} onClick={() => setTab('documents')} />
      <NavButton label={ES.board.clues} icon="🔎" active={tab === 'clues'} badge={clues.length} onClick={() => setTab('clues')} />
      <NavButton label={ES.notebook.title} icon="📓" onClick={() => setNotebookOpen(true)} />
    </>
  )

  return (
    <AppShell session={session} nav={nav}>
      <Page className="space-y-6">
        <Card className="border-2 border-tinta">
          <p className="font-mono text-xs uppercase tracking-widest text-evidencia font-semibold">
            {ES.board.title} · {ES.board.stage} {session.stageIndex + 1}/{stages.length}
          </p>
          <h1 className="font-editorial text-2xl md:text-3xl font-extrabold leading-tight mt-1">{stage?.title}</h1>
          {stage?.briefing && <p className="text-sm text-tinta/85 mt-2 leading-snug">{stage.briefing}</p>}
          {viewer.isHost ? (
            <Btn className="w-full md:w-auto mt-4" onClick={advance}>
              {isLast ? ES.board.openVerdict : ES.board.advanceStage}
            </Btn>
          ) : (
            <p className="text-xs text-tinta/60 mt-3">{ES.board.hostOnly}</p>
          )}
        </Card>

        {tab === 'suspects' && (
          <div className="space-y-4 md:space-y-0 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-5 md:items-start">
            <p className="text-xs text-tinta/75 md:col-span-2 xl:col-span-3">{ES.board.tapSuspect}</p>
            {caseData.characters.map((c) => (
              <FichaSospechoso
                key={c.id}
                character={c}
                mark={nb.marks[c.id] ?? 'none'}
                onMark={(m) => setMark(ownerId, c.id, m)}
              >
                <details className="mt-3">
                  <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-evidencia hover:text-sello transition">
                    {ES.board.claims}
                  </summary>
                  <div className="mt-3">
                    <Cronograma
                      statements={publicClaims(c.id)}
                      locations={caseData.locations}
                      start={caseData.meta.timeframe.start}
                      end={caseData.meta.timeframe.end}
                      stamped={stamped}
                      onToggleStamp={(id) => toggleLiarStamp(ownerId, id)}
                    />
                  </div>
                </details>
              </FichaSospechoso>
            ))}
          </div>
        )}

        {tab === 'timeline' && (
          <div className="space-y-4">
            <Label>{ES.board.timeline}</Label>
            <LocationLegend locations={caseData.locations} />
            <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-10 lg:gap-y-6">
              {caseData.characters.map((c) => (
                <button
                  key={c.id}
                  className="w-full text-left rounded-lg p-2 -m-2 transition hover:bg-tinta/5 active:bg-tinta/10"
                  onClick={() => setOpenId(openId === c.id ? null : c.id)}
                >
                  <p className="text-sm mb-1">
                    {c.avatar.emoji} {c.name}
                    {nb.marks[c.id] === 'liar' && <span className="text-sello font-mono text-[10px] ml-2">⛔ {ES.notebook.liar}</span>}
                  </p>
                  <TimelineStrip
                    statements={publicClaims(c.id)}
                    locations={caseData.locations}
                    start={caseData.meta.timeframe.start}
                    end={caseData.meta.timeframe.end}
                    stamped={stamped}
                  />
                  {openId === c.id && (
                    <ul className="mt-2 space-y-1 text-xs text-tinta/85">
                      {publicClaims(c.id).map((s) => (
                        <li key={s.id}>
                          <span className="font-mono text-evidencia">
                            {s.from}–{s.to}
                          </span>{' '}
                          {s.claimedActivity}
                        </li>
                      ))}
                    </ul>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'documents' && (
          <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
            {docs.length === 0 && <p className="text-sm text-tinta/65">{ES.board.noDocs}</p>}
            {docs.map((d) => (
              <DocumentoView key={d.id} doc={d} characters={caseData.characters} />
            ))}
          </div>
        )}

        {tab === 'clues' && (
          <PistasPanel clues={clues} locations={caseData.locations} sharedClueIds={session.sharedClueIds} wide />
        )}
      </Page>

      <Sheet open={notebookOpen} onClose={() => setNotebookOpen(false)} title={ES.notebook.title}>
        <Libreta caseData={caseData} ownerId={ownerId} canStamp />
      </Sheet>
    </AppShell>
  )
}
