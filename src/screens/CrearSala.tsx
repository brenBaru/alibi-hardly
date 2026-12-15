import { useEffect, useRef, useState } from 'react'
import { loadCase, loadManifest } from '../core/caseLoader'
import type { CaseManifestEntry, MysteryCase } from '../core/caseTypes'
import { normalizeFree } from '../core/freeCase'
import { Plantillas } from '../components/Plantillas'
import { MAX_CASE_BYTES, entryFor, listCustomCases, removeCustomCase, saveCustomCase } from '../core/customCases'
import { playerCap, validateCase } from '../core/validateCase.js'
import type { CaseSummary } from '../core/validateCase.js'
import type { Mode } from '../core/types'
import { Btn, Card, Label, Page } from '../components/ui'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'

export function CrearSala({ onBack, onBuild, initialCaseId }: { onBack: () => void; onBuild?: () => void; initialCaseId?: string }) {
  const createSession = useGame((s) => s.createSession)
  const [cases, setCases] = useState<CaseManifestEntry[] | null>(null)
  const [caseId, setCaseId] = useState('')
  const [mode, setMode] = useState<Mode>('A')
  const [teams, setTeams] = useState(false)
  const [hostNick, setHostNick] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [customs, setCustoms] = useState(() => listCustomCases())
  const [report, setReport] = useState<{ errors: string[]; warnings: string[]; summary: CaseSummary | null } | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadManifest()
      .then((list) => {
        setCases(list)
        setCaseId(initialCaseId ?? list[0]?.id ?? '')
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const create = async () => {
    const entry = allCases.find((c) => c.id === caseId)
    if (!entry) return
    setBusy(true)
    setError('')
    try {
      const own = customs.find((c) => c.entry.id === entry.id)
      const data = own ? own.data : await loadCase(entry.file)
      const rol = data.kind === 'free'
      createSession({ caseFile: entry.file, caseData: data, mode: rol ? 'A' : mode, teamsEnabled: !rol && teams, hostNick })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  const allCases: CaseManifestEntry[] = [...(cases ?? []), ...customs.map((c) => c.entry)]
  const selectedIsRol = customs.find((c) => c.entry.id === caseId)?.data.kind === 'free' || !!allCases.find((c) => c.id === caseId)?.rol

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError('')
    setReport(null)
    if (file.size > MAX_CASE_BYTES) {
      setReport({ errors: [ES.create.uploadTooBig], warnings: [], summary: null })
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      setReport({ errors: [ES.create.uploadNotJson], warnings: [], summary: null })
      return
    }
    const result = validateCase(parsed)
    if (result.errors.length > 0) {
      setReport(result)
      return
    }
    const data = (parsed as { kind?: string }).kind === 'free' ? normalizeFree(parsed) : (parsed as MysteryCase)
    if (cases?.some((c) => c.id === data.id)) {
      setReport({ errors: [`El id «${data.id}» ya lo usa un caso incluido en la app. Cambiá el campo «id» del caso.`], warnings: [], summary: null })
      return
    }
    if (!saveCustomCase(data)) {
      setReport({ errors: [ES.create.uploadNoSpace], warnings: [], summary: null })
      return
    }
    setCustoms(listCustomCases())
    setCaseId(entryFor(data).id)
    setReport(result)
  }

  const removeOwn = (id: string) => {
    removeCustomCase(id)
    setCustoms(listCustomCases())
    if (caseId === id) setCaseId(cases?.[0]?.id ?? '')
  }

  return (
    <main className="min-h-screen px-4 py-6 lg:py-10 page-enter">
      <Page>
        <button
          className="font-mono text-xs uppercase tracking-wider px-3 py-2 -ml-3 rounded-lg transition hover:bg-tinta/10 active:scale-95"
          onClick={onBack}
        >
          ← {ES.common.back}
        </button>
        <h1 className="font-editorial text-4xl font-extrabold mt-2 mb-6">{ES.create.title}</h1>

        <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-12 lg:items-start">
          <div className="space-y-6">
            <div>
              <Label>{ES.create.hostName}</Label>
              <input
                value={hostNick}
                onChange={(e) => setHostNick(e.target.value)}
                placeholder={ES.create.hostNamePlaceholder}
                className="field"
              />
            </div>

            <div>
              <Label>{ES.create.chooseCase}</Label>
              {!cases && !error && <p className="text-sm text-tinta/65">{ES.create.loadingCases}</p>}
              <div className="space-y-3">
                {allCases.map((c) => {
                  const own = customs.find((x) => x.entry.id === c.id)
                  const cap = own ? playerCap(own.data, 'A') : 0
                  return (
                  <div key={c.id} className="relative">
                  <button
                    onClick={() => setCaseId(c.id)}
                    aria-pressed={caseId === c.id}
                    className={`card card-hover w-full text-left p-4 ${
                      caseId === c.id ? 'border-tinta border-2 bg-resaltador/40 shadow-[0_4px_0_0_#1d2630]' : ''
                    }`}
                  >
                    <p className="font-editorial text-xl font-bold leading-tight pr-16">{c.title}</p>
                    <p className="text-sm text-tinta/75 mt-1">{c.tagline}</p>
                    <p className="font-mono text-[11px] text-evidencia font-semibold mt-2">
                      {c.players} {ES.create.players} · {c.durationMin} {ES.create.minutes}
                      {own && cap < own.data.meta.players.max && ` · ${ES.create.modeALimit.replace('{n}', String(cap))}`}
                    </p>
                  </button>
                  {!own && c.rol && (
                    <span className="absolute top-3 right-3 font-mono text-[10px] uppercase bg-evidencia text-papel rounded px-1.5 py-0.5">🎭 {ES.rol.genreLabel}</span>
                  )}
                  {own && (
                    <>
                      <span className="absolute top-3 right-3 font-mono text-[10px] uppercase bg-evidencia text-papel rounded px-1.5 py-0.5">{own.data.kind === 'free' ? `🎭 ${ES.rol.genreLabel}` : ES.create.ownCase}</span>
                      <button
                        className="absolute bottom-2 right-3 font-mono text-[10px] uppercase text-tinta/60 hover:text-sello px-2 py-1"
                        onClick={() => removeOwn(c.id)}
                      >
                        {ES.create.removeCase}
                      </button>
                    </>
                  )}
                  </div>
                  )
                })}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  void onFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <Btn variant="ghost" className="w-full mt-3" onClick={() => fileInput.current?.click()}>
                {ES.create.uploadCase}
              </Btn>
              <p className="text-xs text-tinta/65 mt-2">{ES.create.uploadHint}</p>
              {onBuild && (
                <Btn variant="primary" className="w-full mt-3" onClick={onBuild}>
                  ✏️ Armar mi propio caso
                </Btn>
              )}
              <Plantillas className="w-full mt-3" />
              {report && (
                <div
                  role="status"
                  className={`mt-3 rounded-lg border-2 p-3 text-sm space-y-2 ${report.errors.length ? 'border-sello bg-sello/10' : 'border-ok bg-ok/10'}`}
                >
                  <p className="font-semibold">{report.errors.length ? `❌ ${ES.create.uploadBad}` : `✔ ${ES.create.uploadOk}`}</p>
                  {report.summary && (
                    <p className="font-mono text-[11px]">
                      {report.summary.title} · {report.summary.players.min}-{report.summary.players.max} {ES.create.players} · {report.summary.characters} personajes
                    </p>
                  )}
                  {report.errors.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1">
                      {report.errors.slice(0, 8).map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                      {report.errors.length > 8 && <li>{ES.create.moreErrors.replace('{n}', String(report.errors.length - 8))}</li>}
                    </ul>
                  )}
                  {report.warnings.length > 0 && (
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-tinta/70">{ES.create.warnings}</p>
                      <ul className="list-disc pl-5 space-y-1 text-tinta/80">
                        {report.warnings.slice(0, 5).map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {selectedIsRol ? (
              <Card className="border-2 border-tinta bg-resaltador/40">
                <p className="font-mono text-sm font-semibold uppercase">🎭 {ES.rol.genreLabel}</p>
                <p className="text-sm text-tinta/80 mt-1">{ES.rol.typeHelp}</p>
              </Card>
            ) : (
            <div>
              <Label>{ES.create.mode}</Label>
              <div className="space-y-3">
                <button
                  onClick={() => setMode('A')}
                  aria-pressed={mode === 'A'}
                  className={`card card-hover w-full text-left p-4 ${
                    mode === 'A' ? 'border-tinta border-2 bg-resaltador/40 shadow-[0_4px_0_0_#1d2630]' : ''
                  }`}
                >
                  <p className="font-mono text-sm font-semibold uppercase">
                    {mode === 'A' ? '●' : '○'} {ES.create.modeA}
                  </p>
                  <p className="text-sm text-tinta/75 mt-1">{ES.create.modeAHint}</p>
                </button>

                <div
                  className={`card p-4 ${mode === 'B' ? 'border-tinta border-2 bg-resaltador/40 shadow-[0_4px_0_0_#1d2630]' : ''}`}
                >
                  <button className="w-full text-left rounded transition hover:opacity-80" onClick={() => setMode('B')} aria-pressed={mode === 'B'}>
                    <p className="font-mono text-sm font-semibold uppercase">
                      {mode === 'B' ? '●' : '○'} {ES.create.modeB}
                    </p>
                    <p className="text-sm text-tinta/75 mt-1">{ES.create.modeBHint}</p>
                  </button>
                  {mode === 'B' && (
                    <div className="mt-4 flex gap-3">
                      <Btn variant={teams ? 'quiet' : 'primary'} className="flex-1" onClick={() => setTeams(false)}>
                        {ES.create.individual}
                      </Btn>
                      <Btn variant={teams ? 'primary' : 'quiet'} className="flex-1" onClick={() => setTeams(true)}>
                        {ES.create.teams}
                      </Btn>
                    </div>
                  )}
                  {mode === 'B' && teams && <p className="text-xs text-tinta/75 mt-3">{ES.create.teamsHint}</p>}
                </div>
              </div>
            </div>
            )}

            {error && <p className="text-sm text-sello bg-sello/10 border-2 border-sello/50 rounded-lg p-3">{error}</p>}

            <Btn className="w-full" disabled={!caseId || busy} onClick={create}>
              {busy ? ES.create.creating : ES.create.generateRoom}
            </Btn>
          </div>
        </div>
      </Page>
    </main>
  )
}
