import { BRAND } from './core/brand'
import { ES } from './i18n/es'

export default function App() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-5 p-6 text-center">
      <h1 className="font-editorial text-5xl font-bold">{BRAND.name}</h1>
      <p className="font-mono text-[11px] tracking-widest uppercase text-evidencia max-w-xs">
        {BRAND.subtitle}
      </p>
      <p className="italic text-lg max-w-xs">“{BRAND.tagline}”</p>
      <button className="bg-sello px-6 py-3 rounded font-mono uppercase tracking-wider">
        {ES.home.createGame}
      </button>
      <button className="border border-evidencia text-evidencia px-6 py-3 rounded font-mono uppercase tracking-wider">
        {ES.home.joinWithCode}
      </button>
    </main>
  )
}