import { useState } from 'react'
import type { ReactNode } from 'react'
import { BRAND } from '../core/brand'
import type { Session } from '../core/types'
import { ES } from '../i18n/es'
import { DEBUG } from '../core/debug'
import { useGame } from '../state/useGame'
import { useViewer } from '../state/useViewer'
import { HostPanel } from './HostPanel'
import { PAGE_WIDTH } from './ui'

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
  const role = useGame((s) => s.role)
  const presence = useGame((s) => s.presence)
  const connection = useGame((s) => s.connection)
  const viewer = useViewer(session)
  const hostId = session.players.find((p) => p.isHost)?.id
  const hostOffline = role === 'guest' && connection === 'online' && !!hostId && !presence.includes(hostId)
  const showSwitcher = DEBUG && role === 'host'
  const [armed, setArmed] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 bg-papel/95 backdrop-blur border-b-2 border-tinta">
        <div className={`${PAGE_WIDTH} px-4 py-2 flex flex-wrap items-center gap-x-5 gap-y-2`}>
          <div className="min-w-0 mr-auto lg:mr-0">
            <p className="font-editorial text-xl md:text-2xl font-extrabold leading-none">{BRAND.name}</p>
            <p className="hidden md:block font-mono text-[9px] tracking-[0.2em] uppercase text-tinta/60 mt-1">
              {BRAND.subtitle}
            </p>
          </div>

          <span className="order-2 lg:order-none font-mono text-xs tracking-[0.25em] bg-resaltador border-2 border-tinta rounded px-2 py-0.5 -rotate-1">
            {ES.lobby.room} {session.roomCode}
          </span>

          <span
            className="order-2 lg:order-none lg:ml-auto font-mono text-[10px] uppercase tracking-wider text-tinta/70 flex items-center gap-1.5"
            aria-live="polite"
          >
            <span
              className={`inline-block w-2 h-2 rounded-full ${connection === 'online' ? 'bg-ok' : 'bg-sello animate-pulse'}`}
            />
            {connection === 'online' ? `${presence.length} ${ES.common.connected}` : connection === 'connecting' ? ES.common.connecting : ES.common.offline}
          </span>

          {showSwitcher && (
            <div className="order-4 lg:order-none w-full lg:w-auto flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-tinta/60 shrink-0">
                {ES.common.playingAs}
              </span>
              <select
                value={viewer.id}
                onChange={(e) => setViewer(e.target.value)}
                className="field field-sm flex-1 lg:flex-none lg:min-w-[10rem]"
              >
                {session.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nick}
                    {p.isHost ? ` (${ES.common.host})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <HostPanel session={session} />

          <button
            className={`order-3 lg:order-none min-h-[36px] px-3 font-mono text-[11px] uppercase rounded border-2 transition active:scale-95 ${
              armed
                ? 'border-sello bg-sello text-papel'
                : 'border-tinta/30 text-tinta/60 hover:border-tinta hover:text-tinta hover:bg-tinta/5'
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
        {DEBUG && (
          <p className="text-center font-mono text-[9px] uppercase tracking-widest text-tinta/45 pb-1">
            {ES.common.testMode}
          </p>
        )}
        {(hostOffline || connection === 'offline') && (
          <p className="text-center text-xs font-semibold bg-resaltador border-t-2 border-tinta py-1.5 px-3 anim-fade" role="status">
            {hostOffline ? ES.common.hostOffline : ES.common.offline}
          </p>
        )}
      </header>

      <div className={`flex-1 ${PAGE_WIDTH} lg:flex lg:gap-8 lg:px-4`}>
        {nav && (
          <aside className="hidden lg:block lg:w-52 lg:shrink-0">
            <div className="sticky top-28 flex flex-col gap-3 pt-6">{nav}</div>
          </aside>
        )}
        <main className={`flex-1 min-w-0 px-4 lg:px-0 py-5 ${nav ? 'pb-28' : 'pb-10'} lg:pb-12 page-enter`}>
          {children}
        </main>
      </div>

      {nav && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-papel border-t-2 border-tinta grid grid-flow-col auto-cols-fr pb-[env(safe-area-inset-bottom)]">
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
  mobileOnly = false,
  onClick,
}: {
  label: string
  icon: string
  active?: boolean
  badge?: number
  mobileOnly?: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active}
      className={`${mobileOnly ? 'lg:hidden ' : ''}relative flex flex-col lg:flex-row items-center lg:justify-start gap-0.5 lg:gap-3 py-2.5 lg:px-4 lg:py-3 font-mono text-[10px] lg:text-xs uppercase tracking-wider transition active:scale-95 lg:rounded-xl lg:border-2 ${
        active
          ? 'bg-resaltador text-tinta font-bold lg:border-tinta lg:shadow-[0_3px_0_0_#1d2630]'
          : 'text-tinta/70 hover:bg-tinta/10 hover:text-tinta lg:border-transparent lg:hover:border-tinta/30'
      }`}
    >
      <span className="text-xl lg:text-lg leading-none">{icon}</span>
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="absolute top-1 right-[18%] lg:static lg:ml-auto bg-sello text-papel rounded-full text-[10px] px-1.5 min-w-[1.25rem] text-center">
          {badge}
        </span>
      )}
    </button>
  )
}
