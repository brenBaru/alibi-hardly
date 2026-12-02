import { useEffect, useState } from 'react'
import { ES } from '../i18n/es'

/** Pantalla de transición: el sello «cae» al empezar cada ronda. */
export function RondaIntro({ title }: { title: string }) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const id = window.setTimeout(() => setVisible(false), 2000)
    return () => window.clearTimeout(id)
  }, [])
  if (!visible) return null
  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-tinta/90 anim-fade p-6 text-center"
      onClick={() => setVisible(false)}
    >
      <p className="font-mono text-xs tracking-[0.3em] uppercase text-papel/70">{ES.rounds.newRound}</p>
      <div className="stamp stamp-claro stamp-slam text-xl md:text-4xl px-5 py-3">{title}</div>
      <p className="font-mono text-[11px] uppercase tracking-widest text-papel/50">{ES.rounds.tapToContinue}</p>
    </div>
  )
}
