import { useEffect, useState } from 'react'
import { loadCase } from './core/caseLoader'
import { isCustomFile } from './core/customCases'
import { Btn } from './components/ui'
import { ES } from './i18n/es'
import { ArmarCaso } from './screens/ArmarCaso'
import { CrearSala } from './screens/CrearSala'
import { Dossier } from './screens/Dossier'
import { Home } from './screens/Home'
import { Lobby } from './screens/Lobby'
import { Partida } from './screens/Partida'
import { Revelacion } from './screens/Revelacion'
import { RevelacionRol } from './screens/RevelacionRol'
import { Tablero } from './screens/Tablero'
import { Veredicto } from './screens/Veredicto'
import { VeredictoRol } from './screens/VeredictoRol'
import { useGame } from './state/useGame'

function NoticeBar() {
  const notice = useGame((s) => s.notice)
  const dismiss = useGame((s) => s.dismissNotice)
  if (!notice) return null
  return (
    <div className="fixed top-3 inset-x-3 z-50 flex justify-center pointer-events-none">
      <div
        role="alert"
        className="pointer-events-auto max-w-md w-full card border-2 border-sello bg-papel p-3 flex items-center gap-3 anim-fade"
      >
        <p className="flex-1 text-sm font-semibold">{notice}</p>
        <button className="font-mono text-[11px] uppercase text-evidencia underline underline-offset-4" onClick={dismiss}>
          {ES.common.dismiss}
        </button>
      </div>
    </div>
  )
}

function Game() {
  const session = useGame((s) => s.session)
  const caseData = useGame((s) => s.caseData)
  const setCase = useGame((s) => s.setCase)
  const reset = useGame((s) => s.reset)
  const resume = useGame((s) => s.resume)
  const role = useGame((s) => s.role)
  const kit = useGame((s) => s.kit)
  const caseFull = useGame((s) => s.caseFull)
  const meId = useGame((s) => s.me?.id)
  const [home, setHome] = useState<'home' | 'create' | 'build'>('home')
  const [newCaseId, setNewCaseId] = useState<string | undefined>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    void resume()
  }, [resume])

  const hasSession = !!session
  useEffect(() => {
    if (!hasSession) setHome('home')
  }, [hasSession])

  const caseFile = session?.caseFile
  useEffect(() => {
    // Solo el anfitrión carga el archivo del caso. Los invitados reciben una versión sin secretos por la sala.
    if (!caseFile || caseData || role !== 'host' || isCustomFile(caseFile)) return
    loadCase(caseFile)
      .then(setCase)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
  }, [caseFile, caseData, setCase, attempt, role])

  if (!session) {
    if (home === 'build') {
      return (
        <ArmarCaso
          onBack={() => setHome('create')}
          onUse={(id) => {
            setNewCaseId(id)
            setHome('create')
          }}
        />
      )
    }
    return home === 'create' ? <CrearSala onBack={() => setHome('home')} onBuild={() => setHome('build')} initialCaseId={newCaseId} /> : <Home onCreate={() => setHome('create')} />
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
          <p className="font-mono text-sm text-tinta/75">{role === 'guest' || isCustomFile(caseFile) ? ES.common.receivingCase : ES.common.loading}</p>
        )}
      </main>
    )
  }

  const mine = session.players.find((p) => p.id === meId)
  const waitingKit = role === 'guest' && session.mode === 'A' && !!mine?.characterId && !kit && session.phase !== 'lobby' && session.phase !== 'reveal'
  const waitingFull = role === 'guest' && session.phase === 'reveal' && !caseFull
  if (waitingKit || waitingFull) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 text-center">
        <p className="font-mono text-sm text-tinta/75" role="status">
          {waitingKit ? ES.common.receivingKit : ES.common.receivingReveal}
        </p>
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
    case 'play':
      return <Partida key={session.stageIndex} session={session} caseData={caseData} />
    case 'verdict':
      return caseData.kind === 'free' ? <VeredictoRol session={session} caseData={caseData} /> : <Veredicto session={session} caseData={caseData} />
    case 'reveal':
      return caseData.kind === 'free' ? <RevelacionRol session={session} caseData={caseData} /> : <Revelacion session={session} caseData={caseData} />
  }
}

export default function App() {
  return (
    <>
      <NoticeBar />
      <Game />
    </>
  )
}
