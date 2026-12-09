import { useEffect, useState } from 'react'
import { formatClock } from '../core/gameLogic'
import { ES } from '../i18n/es'
import { useGame } from '../state/useGame'

/** Milisegundos que le quedan al reloj (congelado si está en pausa). `null` si no hay reloj. */
export function useTimeLeft(endsAt?: number, pausedLeftMs?: number): number | null {
  const offset = useGame((s) => s.clockOffset)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  if (pausedLeftMs !== undefined) return pausedLeftMs
  if (!endsAt) return null
  return endsAt - (now + offset)
}

export function RoundTimer({
  endsAt,
  pausedLeftMs,
  big = false,
}: {
  endsAt?: number
  pausedLeftMs?: number
  big?: boolean
}) {
  const left = useTimeLeft(endsAt, pausedLeftMs)
  if (left === null) return null
  const paused = pausedLeftMs !== undefined
  const urgent = !paused && left > 0 && left < 60000
  const size = big ? 'inline-block whitespace-nowrap text-6xl md:text-9xl px-5 py-2 border-4 rounded-xl' : 'text-xl px-2 border-2 rounded'
  return (
    <span
      className={`font-mono font-semibold ${size} ${
        paused
          ? 'border-tinta/40 text-tinta/60'
          : left <= 0
            ? 'border-sello text-sello'
            : urgent
              ? 'border-sello text-sello animate-pulse'
              : 'border-tinta text-tinta'
      }`}
    >
      {!big && (paused ? '⏸ ' : '⏱ ')}{left <= 0 ? ES.rounds.timeUp : formatClock(left)}
      {paused && <span className="font-mono text-[10px] uppercase tracking-widest ml-2 align-middle">{ES.host.paused}</span>}
    </span>
  )
}
