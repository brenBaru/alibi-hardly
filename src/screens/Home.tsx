import { useState } from 'react'
import { BRAND } from '../core/brand'
import { ComoSeJuega } from '../components/ComoSeJuega'
import { Plantillas } from '../components/Plantillas'
import { Btn, Sheet } from '../components/ui'
import { NETWORK_ENABLED } from '../core/env'
import { ES } from '../i18n/es'
import { useInstall } from '../pwa/install'
import { useGame } from '../state/useGame'

export function Home({ onCreate }: { onCreate: () => void }) {
  const joinRoom = useGame((s) => s.joinRoom)
  const savedNick = useGame((s) => s.me?.nick ?? '')
  const [code, setCode] = useState(() => (new URLSearchParams(window.location.search).get('sala') ?? '').toUpperCase().slice(0, 4))
  const [nick, setNick] = useState(savedNick)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pwa = useInstall()
  const [howTo, setHowTo] = useState(false)

  const join = async () => {
    setBusy(true)
    setError('')
    const result = await joinRoom(code, nick)
    if (!result.ok) {
      setError(result.error)
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md lg:max-w-5xl lg:grid lg:grid-cols-[1.15fr_1fr] lg:gap-14 lg:items-center page-enter">
        <div className="carpeta p-4 pt-6 lg:p-6 lg:pt-8 mb-10 lg:mb-0">
          <div className="card card-taped px-6 py-10 text-center">
            <span className="stamp stamp-slam text-[10px] md:text-xs absolute -top-3 right-3">{ES.home.confidential}</span>
            <p className="font-mono text-[11px] tracking-[0.3em] uppercase text-tinta/60 mb-4">{ES.home.caseFile} N° 0001-A</p>
            <h1 className="font-editorial text-[2.9rem] md:text-6xl font-extrabold leading-[0.95] tracking-tight">
              {BRAND.name}
            </h1>
            <p className="font-mono text-[11px] tracking-[0.18em] uppercase text-evidencia font-semibold mt-5 max-w-xs mx-auto leading-relaxed">
              {BRAND.subtitle}
            </p>
            <div className="h-px bg-tinta/25 my-6" />
            <p className="font-editorial italic text-xl md:text-2xl leading-snug max-w-sm mx-auto">“{BRAND.tagline}”</p>
          </div>
        </div>

        <div className="space-y-4">
          <Btn className="w-full" onClick={onCreate}>
            {ES.home.createGame}
          </Btn>
          <Btn variant="quiet" className="w-full" onClick={() => setHowTo(true)}>
            {ES.home.howTo}
          </Btn>
          <Plantillas className="w-full" />
          {!pwa.standalone && pwa.canPrompt && (
            <Btn variant="quiet" className="w-full" onClick={() => void pwa.install()}>
              📲 {ES.home.install}
            </Btn>
          )}
          {pwa.showIosHint && <p className="text-xs text-tinta/70 text-center">{ES.home.installIos}</p>}
          <div className="card p-4 space-y-3">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
              placeholder={ES.home.codePlaceholder}
              aria-label={ES.home.codePlaceholder}
              className="field text-center font-mono tracking-[0.4em] uppercase"
            />
            <input
              value={nick}
              onChange={(e) => setNick(e.target.value.slice(0, 20))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && code.length === 4 && nick.trim() && !busy) void join()
              }}
              placeholder={ES.home.yourNamePlaceholder}
              aria-label={ES.home.yourName}
              className="field"
            />
            <Btn variant="ghost" className="w-full" disabled={code.length < 4 || !nick.trim() || busy} onClick={() => void join()}>
              {busy ? ES.home.joining : ES.home.joinWithCode}
            </Btn>
            {error && (
              <p className="text-sm text-sello font-semibold" role="alert">
                {error}
              </p>
            )}
            {!NETWORK_ENABLED && <p className="text-[11px] text-tinta/60 leading-snug">{ES.home.localOnly}</p>}
          </div>
        </div>
      </div>

      <Sheet open={howTo} onClose={() => setHowTo(false)} title={ES.howTo.title}>
        <ComoSeJuega />
      </Sheet>
    </main>
  )
}
