import { useEffect, useState } from 'react'
import { loadCase } from './core/caseLoader'
import { Btn } from './components/ui'
import { ES } from './i18n/es'
import { CrearSala } from './screens/CrearSala'
import { Dossier } from './screens/Dossier'
import { Home } from './screens/Home'
import { Lobby } from './screens/Lobby'
import { Revelacion } from './screens/Revelacion'
import { Tablero } from './screens/Tablero'
import { Veredicto } from './screens/Veredicto'
import { useGame } from './state/gameStore'

export default function App() {
  const session = useGame((s) => s.session)
  const caseData = useGame((s) => s.caseData)
  const setCase = useGame((s) => s.setCase)
  const reset = useGame((s) => s.reset)
  const [home, setHome] = useState<'home' | 'create'>('home')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const hasSession = !!session
  useEffect(() => {
    if (!hasSession) setHome('home')
  }, [hasSession])

  const caseFile = session?.caseFile
  useEffect(() => {
    if (!caseFile || caseData) return
    loadCase(caseFile)
      .then(setCase)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [caseFile, caseData, setCase, attempt])

  if (!session) {
    return home === 'create' ? <CrearSala onBack={() => setHome('home')} /> : <Home onCreate={() => setHome('create')} />
  }

  if (!caseData) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        {error ? (
          <>
            <p className="text-sello font-semibold max-w-xs">{error}</p>
            <Btn
              onClick={() => {
                setError('')
                setAttempt(attempt + 1)
              }}
            >
              {ES.common.retry}
            </Btn>
            <Btn variant="quiet" onClick={reset}>
              {ES.common.leave}
            </Btn>
          </>
        ) : (
          <p className="font-mono text-sm text-tinta/75">{ES.common.loading}</p>
        )}
      </main>
    )
  }

  switch (session.phase) {
    case 'lobby':
      return <Lobby session={session} caseData={caseData} />
    case 'r1_alibis':
    case 'r2_evidence':
    case 'r3_accusation':
      return <Dossier key={session.phase} session={session} caseData={caseData} />
    case 'investigation':
      return <Tablero session={session} caseData={caseData} />
    case 'verdict':
      return <Veredicto session={session} caseData={caseData} />
    case 'reveal':
      return <Revelacion session={session} caseData={caseData} />
  }
}
