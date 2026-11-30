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
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      className={`font-mono text-xs font-bold uppercase tracking-widest px-3 py-1 rounded transition disabled:opacity-30 ${
        active
          ? 'border-2 border-sello text-sello -rotate-6 bg-sello/10'
          : 'border border-white/20 text-white/50'
      }`}
    >
      ⛔ {ES.notebook.stamp}
    </button>
  )
}
