import { useState } from 'react'
import type { ReactNode } from 'react'
import { BRAND } from '../core/brand'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { useGame } from '../state/gameStore'

export function AppShell({
  session,
  children,
  nav,
}: {
  session: Session
  children: ReactNode
  nav?: ReactNode
}) {
  const setViewer = useGame((s) => s.setViewer)
  const reset = useGame((s) => s.reset)
  const [armed, setArmed] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-fondo/95 backdrop-blur border-b border-white/10 px-4 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-editorial text-lg font-bold leading-none">{BRAND.name}</p>
            <p className="font-mono text-[10px] tracking-widest text-evidencia">
              {ES.lobby.room} {session.roomCode}
            </p>
          </div>
          <button
            className={`font-mono text-[11px] uppercase px-2 py-1 rounded border ${
              armed ? 'border-sello text-sello' : 'border-white/15 text-white/50'
            }`}
            onClick={() => {
              if (armed) reset()
              else {
                setArmed(true)
                window.setTimeout(() => setArmed(false), 3000)
              }
            }}
          >
            {armed ? ES.common.leaveConfirm : ES.common.leave}
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-white/40 shrink-0">{ES.common.playingAs}</span>
          <select
            value={session.viewerId}
            onChange={(e) => setViewer(e.target.value)}
            className="flex-1 min-w-0 bg-papel border border-white/15 rounded px-2 py-1 text-sm"
          >
            {session.players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nick}
                {p.isHost ? ` (${ES.common.host})` : ''}
              </option>
            ))}
          </select>
        </div>
        <p className="font-mono text-[9px] uppercase tracking-widest text-white/30 mt-1">{ES.common.testMode}</p>
      </header>

      <main className={`flex-1 px-4 py-4 ${nav ? 'pb-24' : 'pb-10'}`}>{children}</main>

      {nav && (
        <nav className="fixed bottom-0 inset-x-0 z-40 bg-papel border-t border-white/10 grid grid-flow-col auto-cols-fr">
          {nav}
        </nav>
      )}
    </div>
  )
}

export function NavButton({
  label,
  icon,
  active = false,
  badge,
  onClick,
}: {
  label: string
  icon: string
  active?: boolean
  badge?: number
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 py-2.5 font-mono text-[10px] uppercase tracking-wider ${
        active ? 'text-evidencia' : 'text-white/60'
      }`}
    >
      <span className="text-lg leading-none">{icon}</span>
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="absolute top-1 right-[22%] bg-sello text-white rounded-full text-[9px] px-1.5">{badge}</span>
      )}
    </button>
  )
}
