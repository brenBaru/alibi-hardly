import { ES } from '../i18n/es'
import type { Mark } from '../core/types'

const OPTIONS: { key: Exclude<Mark, 'none'>; label: string; on: string }[] = [
  { key: 'innocent', label: ES.notebook.innocent, on: 'bg-ok text-papel' },
  { key: 'suspect', label: ES.notebook.suspect, on: 'bg-resaltador text-tinta' },
  { key: 'liar', label: ES.notebook.liar, on: 'bg-sello text-papel' },
]

export function MarkChips({ value, onChange }: { value: Mark; onChange: (m: Mark) => void }) {
  return (
    <div className="flex gap-2 flex-wrap">
      {OPTIONS.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(value === o.key ? 'none' : o.key)}
          className={`chip-btn ${value === o.key ? o.on : 'bg-papel text-tinta/70 hover:bg-tinta/5'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
