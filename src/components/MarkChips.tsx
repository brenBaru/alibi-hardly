import { ES } from '../i18n/es'
import type { Mark } from '../core/types'

const OPTIONS: { key: Exclude<Mark, 'none'>; label: string; active: string }[] = [
  { key: 'innocent', label: ES.notebook.innocent, active: 'bg-emerald-600/30 border-emerald-500 text-emerald-300' },
  { key: 'suspect', label: ES.notebook.suspect, active: 'bg-evidencia/20 border-evidencia text-evidencia' },
  { key: 'liar', label: ES.notebook.liar, active: 'bg-sello/25 border-sello text-sello' },
]

export function MarkChips({ value, onChange }: { value: Mark; onChange: (m: Mark) => void }) {
  return (
    <div className="flex gap-1.5 flex-wrap">
      {OPTIONS.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => onChange(value === o.key ? 'none' : o.key)}
          className={`px-2.5 py-1 rounded border font-mono text-[11px] uppercase tracking-wide ${
            value === o.key ? o.active : 'border-white/15 text-white/50'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
