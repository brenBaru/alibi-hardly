import { useEffect } from 'react'
import type { ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'quiet'

const VARIANTS: Record<Variant, string> = {
  primary: 'btn-primary',
  ghost: 'btn-ghost',
  quiet: 'btn-quiet',
}

/** Ancho de contenido: columna en celular, más ancho en tablet y compu. */
export const PAGE_WIDTH = 'w-full max-w-md md:max-w-2xl lg:max-w-6xl mx-auto'

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`${PAGE_WIDTH} ${className}`}>{children}</div>
}

export function Btn({
  children,
  onClick,
  variant = 'primary',
  disabled = false,
  className = '',
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: Variant
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`btn ${VARIANTS[variant]} ${className}`}>
      {children}
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card p-4 ${className}`}>{children}</div>
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2.5">
      <span className="label-tape">{children}</span>
    </p>
  )
}

export function Chip({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span className="chip" style={color ? { borderColor: color, color } : undefined}>
      {children}
    </span>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end md:justify-center md:items-center md:p-6 bg-tinta/60 anim-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-sube w-full md:max-w-2xl bg-fondo border-t-2 md:border-2 border-tinta rounded-t-2xl md:rounded-2xl max-h-[90vh] md:max-h-[85vh] overflow-y-auto p-4 md:p-6 pb-10 md:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-editorial text-2xl font-bold">{title}</h2>
          <button
            aria-label="Cerrar"
            className="w-10 h-10 rounded-full border-2 border-tinta bg-papel font-mono text-sm transition hover:bg-resaltador active:scale-90"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: T; label: string }[]
  value: T
  onChange: (key: T) => void
}) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className="tab"
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
