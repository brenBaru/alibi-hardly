import { useState } from 'react'
import { BRAND } from '../core/brand'
import { Btn } from '../components/ui'
import { ES } from '../i18n/es'

export function Home({ onCreate }: { onCreate: () => void }) {
  const [code, setCode] = useState('')
  const [info, setInfo] = useState(false)

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-5 p-6 text-center">
      <h1 className="font-editorial text-5xl font-bold">{BRAND.name}</h1>
      <p className="font-mono text-[11px] tracking-widest uppercase text-evidencia max-w-xs">{BRAND.subtitle}</p>
      <p className="italic text-lg max-w-xs">“{BRAND.tagline}”</p>

      <div className="w-full max-w-xs space-y-3 mt-4">
        <Btn className="w-full" onClick={onCreate}>
          {ES.home.createGame}
        </Btn>
        <div className="border border-white/10 rounded-lg p-3 space-y-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
            placeholder={ES.home.codePlaceholder}
            className="w-full bg-papel border border-white/15 rounded px-3 py-2 text-center font-mono tracking-[0.4em] uppercase"
          />
          <Btn variant="ghost" className="w-full" disabled={code.length < 4} onClick={() => setInfo(true)}>
            {ES.home.joinWithCode}
          </Btn>
          {info && <p className="text-xs text-white/70 leading-snug">{ES.home.joinInfo}</p>}
        </div>
      </div>
    </main>
  )
}
