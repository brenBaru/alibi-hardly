import { useEffect, useState } from 'react'
import { formatClock } from '../core/gameLogic'
import { ES } from '../i18n/es'

export function RoundTimer({ endsAt }: { endsAt?: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  if (!endsAt) return null
  const left = endsAt - now
  const urgent = left > 0 && left < 60000
  return (
    <span
      className={`font-mono text-xl font-semibold px-2 rounded border-2 ${
        left <= 0 ? 'border-sello text-sello' : urgent ? 'border-sello text-sello animate-pulse' : 'border-tinta text-tinta'
      }`}
    >
      ⏱ {left <= 0 ? ES.rounds.timeUp : formatClock(left)}
    </span>
  )
}
