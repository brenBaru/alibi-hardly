import { useEffect, useMemo, useRef, useState } from 'react'
import { AppShell, NavButton } from '../components/AppShell'
import { Foto } from '../components/FichaSospechoso'
import { Libreta } from '../components/Libreta'
import { PistasPanel } from '../components/PistasPanel'
import { RoundTimer } from '../components/RoundTimer'
import { Secreto } from '../components/Secreto'
import { Btn, Card, Label, Page, Sheet, Tabs } from '../components/ui'
import { privateKit } from '../core/antispoiler'
import type { MysteryCase } from '../core/caseTypes'
import { ownerOf, visibleClues } from '../core/gameLogic'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'
import { useViewer } from '../state/useViewer'

const seenKey = (room: string) => `alibi-pistas-vistas-${room}`
function loadSeen(room: string): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(seenKey(room)) ?? '[]') as string[]
  } catch {
    return []
  }
}
function saveSeen(room: string, ids: string[]) {
  try {
    sessionStorage.setItem(seenKey(room), JSON.stringify(ids))
  } catch {
    /* sin almacenamiento: solo se pierde el recuerdo de las vistas */
  }
}

type Tab = 'me' | 'who' | 'objectives'

function HostStage({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const advance = useGame((s) => s.advance)
  const releaseClue = useGame((s) => s.releaseClue)
  const free = caseData.free!
  const stage = free.stages[session.stageIndex]
  const last = session.stageIndex >= free.stages.length - 1
  const released = new Set(session.releasedClueIds ?? [])
  if (!stage) return null
  return (
    <div className="space-y-3">
      <details>
        <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-evidencia hover:text-sello transition">
          {ES.rol.hostDrops} ({stage.drops.filter((d) => released.has(d.clueId)).length}/{stage.drops.length})
        </summary>
        <ul className="space-y-2 mt-3">
          {stage.drops.map((d) => {
            const clue = caseData.clues.find((c) => c.id === d.clueId)
            const out = released.has(d.clueId)
            const to = clue?.unlock.privateTo
            return (
              <li key={d.clueId} className="card p-2.5 text-sm flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className={`font-semibold truncate ${out ? 'text-ok' : ''}`}>
                    {out ? '✔' : '⏳'} {clue?.title}
                  </p>
                  <p className="font-mono text-[10px] text-tinta/60 uppercase">
                    {ES.rol.dropAt} {d.atMin} ·{' '}
                    {to ? `${ES.rol.dropTo} ${to.map((id) => caseData.characters.find((c) => c.id === id)?.name ?? id).join(', ')}` : ES.rol.dropAll}
                  </p>
                </div>
                {!out && (
                  <button className="chip-btn bg-resaltador text-tinta" onClick={() => releaseClue(d.clueId)}>
                    {ES.rol.dropNow}
                  </button>
                )}
              </li>
            )
          })}
          {stage.drops.length === 0 && <li className="text-sm text-tinta/65">—</li>}
        </ul>
      </details>
      <Btn className="w-full" onClick={advance}>
        {last ? ES.rol.openBallot : ES.rol.nextStage}
      </Btn>
    </div>
  )
}

export function Partida({ session, caseData }: { session: Session; caseData: MysteryCase }) {
  const [tab, setTab] = useState<Tab>('me')
  const [view, setView] = useState<'dossier' | 'clues'>('dossier')
  const [notebookOpen, setNotebookOpen] = useState(false)
  const role = useGame((s) => s.role)
  const guestKit = useGame((s) => s.kit)
  const shareClue = useGame((s) => s.shareClue)
  const toggleObjective = useGame((s) => s.toggleObjective)
  const done = useGame((s) => s.objectivesDone)

  const free = caseData.free!
  const viewer = useViewer(session)
  const character = caseData.characters.find((c) => c.id === viewer.characterId)
  const ownerId = ownerOf(session, viewer)
  const clues = useMemo(() => visibleClues(caseData, session, viewer), [caseData, session, viewer])
  const stage = free.stages[session.stageIndex]
  // Pistas nuevas: aviso arriba + etiqueta «Nueva» hasta que se abre la solapa de pistas.
  const room = session.roomCode
  const seen = useRef<Set<string>>(new Set(loadSeen(room)))
  const [fresh, setFresh] = useState<string[]>([])
  const [toast, setToast] = useState<string[]>([])
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    const incoming = clues.filter((c) => !seen.current.has(c.id)).map((c) => c.id)
    if (incoming.length === 0) return
    incoming.forEach((id) => seen.current.add(id))
    saveSeen(room, [...seen.current])
    setFresh((f) => [...f, ...incoming])
    setToast(incoming)
    try {
      navigator.vibrate?.(120)
    } catch {
      /* no todos los celulares vibran */
    }
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast([]), 7000)
  }, [clues, room])
  useEffect(() => () => clearTimeout(toastTimer.current), [])
  const cluesVisible = view === 'clues' || (typeof window !== 'undefined' && window.innerWidth >= 1024)
  useEffect(() => {
    if (cluesVisible && fresh.length > 0) {
      const t = setTimeout(() => setFresh([]), 4000)
      return () => clearTimeout(t)
    }
  }, [cluesVisible, fresh])
  const toastClue = toast.length > 0 ? clues.find((c) => c.id === toast[toast.length - 1]) : undefined
  const kit = useMemo(
    () => (role === 'host' && viewer.characterId ? privateKit(caseData, viewer.characterId, session) : guestKit),
    [role, caseData, viewer.characterId, session, guestKit],
  )
  const groups = kit?.groups ?? []
  const sections = character?.dossier.sections ?? []

  const nav = (
    <>
      <NavButton label={ES.rol.me} icon="📁" active={view === 'dossier'} mobileOnly onClick={() => setView('dossier')} />
      <NavButton label={ES.dossier.clues} icon="🔎" active={view === 'clues'} badge={fresh.length || clues.length} mobileOnly onClick={() => setView('clues')} />
      <NavButton label={ES.dossier.notebook} icon="📓" onClick={() => setNotebookOpen(true)} />
    </>
  )

  return (
    <AppShell session={session} nav={nav}>
      {toastClue && (
        <div className="fixed inset-x-0 bottom-24 lg:bottom-6 z-50 flex justify-center px-4 pointer-events-none" role="status" aria-live="polite">
          <button
            type="button"
            className="pointer-events-auto anim-sube flex max-w-md items-center gap-3 rounded-lg border-2 border-tinta bg-resaltador px-4 py-3 text-left text-tinta shadow-lg"
            onClick={() => {
              setView('clues')
              setToast([])
            }}
          >
            <span className="text-xl" aria-hidden>
              🔎
            </span>
            <span className="min-w-0">
              <span className="block font-mono text-[11px] font-bold uppercase tracking-widest">
                {toast.length > 1 ? `${toast.length} ${ES.rol.newClues}` : ES.rol.newClue}
              </span>
              <span className="block truncate font-semibold">{toastClue.title}</span>
            </span>
            <span className="ml-2 font-mono text-xs underline">{ES.rol.seeClue}</span>
          </button>
        </div>
      )}
      <Page>
        {stage && (
          <Card className="mb-6 border-2 border-tinta bg-papel">
            <div className="lg:grid lg:grid-cols-[1fr_auto] lg:gap-8 lg:items-start">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-tinta/60">
                  {ES.rol.stage} {session.stageIndex + 1} {ES.rol.of} {free.stages.length}
                </p>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h2 className="font-editorial text-xl md:text-2xl font-extrabold">{stage.title}</h2>
                  <RoundTimer endsAt={session.roundEndsAt} pausedLeftMs={session.pausedLeftMs} />
                </div>
                {stage.briefing && <p className="text-[0.95rem] leading-relaxed mt-3">{stage.briefing}</p>}
                {stage.prompts.length > 0 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-widest text-evidencia hover:text-sello transition">
                      {ES.rol.prompts} ({stage.prompts.length})
                    </summary>
                    <ul className="space-y-1.5 text-[0.95rem] mt-3">
                      {stage.prompts.map((p, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-sello font-bold">▸</span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <div className="mt-4 lg:mt-0 lg:w-72">
                {viewer.isHost ? <HostStage session={session} caseData={caseData} /> : <p className="text-xs text-tinta/65">{ES.rol.hostOnly}</p>}
              </div>
            </div>
          </Card>
        )}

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
                    { key: 'me', label: ES.rol.me },
                    { key: 'objectives', label: ES.rol.objectives },
                    { key: 'who', label: ES.rol.who },
                  ]}
                />

                {tab === 'me' && (
                  <div className="space-y-5">
                    {sections.map((sec, i) => {
                      const secret = /secret/i.test(sec.title)
                      return (
                        <Card key={i} className={secret ? 'border-sello/60 border-2 card-taped pt-6' : ''}>
                          <Label>{sec.title}</Label>
                          {secret ? (
                            <Secreto>
                              <p className="text-[0.95rem] leading-relaxed whitespace-pre-line">{sec.text}</p>
                            </Secreto>
                          ) : (
                            <p className="text-[0.95rem] leading-relaxed whitespace-pre-line">{sec.text}</p>
                          )}
                        </Card>
                      )
                    })}
                    {groups.map((g) => (
                      <Card key={g.id} className="border-2 border-evidencia/70 bg-evidencia/5">
                        <Label>
                          🤝 {ES.rol.groupTitle} · {g.name}
                        </Label>
                        <p className="text-xs text-tinta/70 mb-2">
                          {ES.rol.groupWith}: {g.members.map((m) => m.name).join(', ')}
                        </p>
                        <Secreto>
                          <p className="text-[0.95rem] leading-relaxed whitespace-pre-line">{g.text}</p>
                        </Secreto>
                      </Card>
                    ))}
                    <Card>
                      <Label>{ES.dossier.bio}</Label>
                      <p className="text-[0.95rem] leading-relaxed text-tinta/85">{character.publicBio}</p>
                    </Card>
                  </div>
                )}

                {tab === 'objectives' && (
                  <ul className="space-y-3">
                    {character.dossier.objectives.length === 0 && <li className="text-sm text-tinta/65">—</li>}
                    {character.dossier.objectives.map((o) => {
                      const checked = (done[viewer.id] ?? []).includes(o.id)
                      return (
                        <li key={o.id} className={`card p-3 ${checked ? 'border-ok border-2 bg-ok/10' : ''}`}>
                          <p className="text-[0.95rem] leading-snug">{o.text}</p>
                          {o.successCondition && <p className="text-xs text-tinta/60 mt-1">{o.successCondition}</p>}
                          <div className="flex items-center justify-between mt-3 gap-2">
                            <span className="font-mono text-xs font-semibold text-evidencia">
                              {o.points} {ES.dossier.points}
                            </span>
                            {o.autoCheck ? (
                              <span className="text-[11px] text-tinta/60 text-right">{ES.rol.autoObjective}</span>
                            ) : (
                              <button
                                onClick={() => toggleObjective(viewer.id, o.id)}
                                aria-pressed={checked}
                                className={`chip-btn ${checked ? 'bg-ok text-papel' : 'bg-papel text-tinta/70 hover:bg-tinta/5'}`}
                              >
                                {checked ? '✔' : '○'} {ES.rol.manualDone}
                              </button>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {tab === 'who' && (
                  <ul className="space-y-3">
                    {caseData.characters
                      .filter((c) => c.id !== character.id)
                      .map((c) => (
                        <li key={c.id} className="card p-3 flex gap-3">
                          <Foto character={c} size={52} />
                          <div className="min-w-0">
                            <p className="font-editorial text-base font-bold">{c.name}</p>
                            <p className="font-mono text-[10px] uppercase text-evidencia font-semibold">{c.role}</p>
                            <p className="text-sm text-tinta/80 mt-1">{c.publicBio}</p>
                          </div>
                        </li>
                      ))}
                  </ul>
                )}
              </>
            )}
          </section>

          <section className={view === 'dossier' ? 'hidden lg:block' : ''}>
            <Label>
              {ES.dossier.clues} · {clues.length}
            </Label>
            <PistasPanel newIds={fresh} clues={clues} locations={[]} sharedClueIds={session.sharedClueIds} onShare={shareClue} />
          </section>
        </div>
      </Page>

      <Sheet open={notebookOpen} onClose={() => setNotebookOpen(false)} title={ES.notebook.title}>
        <Libreta caseData={caseData} ownerId={ownerId} excludeCharacterId={character?.id} canStamp={false} />
      </Sheet>
    </AppShell>
  )
}
