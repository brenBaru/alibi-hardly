import { useEffect, useState } from 'react'
import { loadCase, loadManifest } from '../core/caseLoader'
import type { CaseManifestEntry } from '../core/caseTypes'
import type { Mode } from '../core/types'
import { Btn, Card, Label } from '../components/ui'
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
    <main className="min-h-screen px-4 py-6 max-w-md mx-auto space-y-5">
      <button className="font-mono text-xs uppercase text-white/60" onClick={onBack}>
        ← {ES.create.title}
      </button>

      <div>
        <Label>{ES.create.hostName}</Label>
        <input
          value={hostNick}
          onChange={(e) => setHostNick(e.target.value)}
          placeholder={ES.create.hostNamePlaceholder}
          className="w-full bg-papel border border-white/15 rounded px-3 py-3"
        />
      </div>

      <div>
        <Label>{ES.create.chooseCase}</Label>
        {!cases && !error && <p className="text-sm text-white/60">{ES.create.loadingCases}</p>}
        <div className="space-y-2">
          {cases?.map((c) => (
            <button
              key={c.id}
              onClick={() => setCaseId(c.id)}
              className={`w-full text-left rounded-lg border p-3 ${
                caseId === c.id ? 'border-evidencia bg-evidencia/10' : 'border-white/10 bg-papel'
              }`}
            >
              <p className="font-editorial text-lg leading-tight">{c.title}</p>
              <p className="text-sm text-white/70 mt-1">{c.tagline}</p>
              <p className="font-mono text-[11px] text-evidencia mt-2">
                {c.players} {ES.create.players} · {c.durationMin} {ES.create.minutes}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label>{ES.create.mode}</Label>
        <div className="space-y-2">
          <Card className={mode === 'A' ? 'border-evidencia' : ''}>
            <button className="w-full text-left" onClick={() => setMode('A')}>
              <p className="font-mono text-sm uppercase">{mode === 'A' ? '●' : '○'} {ES.create.modeA}</p>
              <p className="text-xs text-white/60 mt-1">{ES.create.modeAHint}</p>
            </button>
          </Card>
          <Card className={mode === 'B' ? 'border-evidencia' : ''}>
            <button className="w-full text-left" onClick={() => setMode('B')}>
              <p className="font-mono text-sm uppercase">{mode === 'B' ? '●' : '○'} {ES.create.modeB}</p>
              <p className="text-xs text-white/60 mt-1">{ES.create.modeBHint}</p>
            </button>
            {mode === 'B' && (
              <div className="mt-3 flex gap-2">
                <Btn variant={teams ? 'quiet' : 'ghost'} className="flex-1" onClick={() => setTeams(false)}>
                  {ES.create.individual}
                </Btn>
                <Btn variant={teams ? 'ghost' : 'quiet'} className="flex-1" onClick={() => setTeams(true)}>
                  {ES.create.teams}
                </Btn>
              </div>
            )}
            {mode === 'B' && teams && <p className="text-xs text-white/60 mt-2">{ES.create.teamsHint}</p>}
          </Card>
        </div>
      </div>

      {error && <p className="text-sm text-sello border border-sello/50 rounded p-2">{error}</p>}

      <Btn className="w-full" disabled={!caseId || busy} onClick={create}>
        {busy ? ES.create.creating : ES.create.generateRoom}
      </Btn>
    </main>
  )
}
