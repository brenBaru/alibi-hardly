import { useState } from 'react'
import type { ReactNode } from 'react'
import { ES } from '../i18n/es'

/** Contenido tapado: se lee manteniendo apretado, o dejándolo visible a propósito. */
export function Secreto({ children }: { children: ReactNode }) {
  const [holding, setHolding] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = holding || pinned

  return (
    <div>
      <div
        className="redactado cursor-pointer"
        data-open={open}
        role="button"
        tabIndex={0}
        aria-label={ES.dossier.holdToRead}
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') setHolding(true)
        }}
        onKeyUp={() => setHolding(false)}
      >
        <div className="redactado-texto">{children}</div>
        <div className="redactado-tapa">🔒 {ES.dossier.holdToRead}</div>
      </div>
      <button
        type="button"
        className="mt-2 font-mono text-[11px] uppercase tracking-widest text-evidencia underline underline-offset-4 hover:text-sello"
        onClick={() => setPinned(!pinned)}
      >
        {pinned ? ES.dossier.hideAgain : ES.dossier.keepVisible}
      </button>
    </div>
  )
}
