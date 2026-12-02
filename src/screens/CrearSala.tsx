import { useEffect, useState } from 'react'
import { loadCase, loadManifest } from '../core/caseLoader'
import type { CaseManifestEntry } from '../core/caseTypes'
import type { Mode } from '../core/types'
import { Btn, Label, Page } from '../components/ui'
import { ES } from '../i18n/es'
import { useGame } from '../state/gameStore'

export function CrearSala({ onBack }: { onBack: () => void }) {
  const createSession = useGame((s) => s.createSession)
  const [cases, setCases] = useState<CaseManifestEntry[] | null>(null)
  const [caseId, setCaseId] = useState('')
  const [mode, setMode] = useState<Mode>('A')
  const [teams, setTeams] = useState(false)
  const [hostNick, setHostNick] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    loadManifest()
      .then((list) => {
        setCases(list)
        setCaseId(list[0]?.id ?? '')
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [])

  const create = async () => {
    const entry = cases?.find((c) => c.id === caseId)
    if (!entry) return
    setBusy(true)
    setError('')
    try {
      const data = await loadCase(entry.file)
      createSession({ caseFile: entry.file, caseData: data, mode, teamsEnabled: teams, hostNick })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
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
                {cases?.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCaseId(c.id)}
                    aria-pressed={caseId === c.id}
                    className={`card card-hover w-full text-left p-4 ${
                      caseId === c.id ? 'border-tinta border-2 bg-resaltador/40 shadow-[0_4px_0_0_#1d2630]' : ''
                    }`}
                  >
                    <p className="font-editorial text-xl font-bold leading-tight">{c.title}</p>
                    <p className="text-sm text-tinta/75 mt-1">{c.tagline}</p>
                    <p className="font-mono text-[11px] text-evidencia font-semibold mt-2">
                      {c.players} {ES.create.players} · {c.durationMin} {ES.create.minutes}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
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
