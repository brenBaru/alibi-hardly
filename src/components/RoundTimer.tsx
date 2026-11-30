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
  return (
    <span className={`font-mono text-lg ${left <= 0 ? 'text-sello' : 'text-evidencia'}`}>
      ⏱ {left <= 0 ? ES.rounds.timeUp : formatClock(left)}
    </span>
  )
}
