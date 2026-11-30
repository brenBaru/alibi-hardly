import type { ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'quiet'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-sello text-white',
  ghost: 'border border-evidencia text-evidencia',
  quiet: 'border border-white/15 text-white/80',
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
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-3 rounded font-mono uppercase tracking-wider text-sm transition active:scale-[.98] disabled:opacity-40 disabled:active:scale-100 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-papel border border-white/10 rounded-lg p-4 ${className}`}>{children}</div>
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-widest text-evidencia mb-2">{children}</p>
}

export function Chip({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="inline-block font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-white/20 text-white/70"
      style={color ? { borderColor: color, color } : undefined}
    >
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
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70" onClick={onClose}>
      <div
        className="bg-fondo border-t border-evidencia/40 rounded-t-2xl max-h-[90vh] overflow-y-auto p-4 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-editorial text-2xl">{title}</h2>
          <button className="font-mono text-xs uppercase text-white/60 px-2 py-1" onClick={onClose}>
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
    <div className="flex gap-1 overflow-x-auto border-b border-white/10 mb-4">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`px-3 py-2 font-mono text-xs uppercase tracking-wider whitespace-nowrap border-b-2 ${
            value === t.key ? 'border-evidencia text-evidencia' : 'border-transparent text-white/50'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
