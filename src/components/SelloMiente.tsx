import { ES } from '../i18n/es'

export function SelloMiente({
  active,
  onToggle,
  disabled = false,
}: {
  active: boolean
  onToggle: () => void
  disabled?: boolean
}) {
  const press = () => {
    if (!active && typeof navigator !== 'undefined') navigator.vibrate?.(25)
    onToggle()
  }
  return (
    <button
      type="button"
      onClick={press}
      disabled={disabled}
      aria-pressed={active}
      className={`min-h-[44px] px-3 font-mono text-xs font-bold uppercase tracking-[0.18em] rounded-md transition active:scale-95 disabled:opacity-30 ${
        active
          ? 'stamp stamp-slam'
          : 'border-2 border-dashed border-tinta/40 text-tinta/60 hover:border-sello hover:text-sello hover:bg-sello/5'
      }`}
    >
      ⛔ {ES.notebook.stamp}
    </button>
  )
}
