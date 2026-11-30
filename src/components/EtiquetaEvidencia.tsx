import type { Clue, Location } from '../core/caseTypes'
import { ES } from '../i18n/es'
import { Btn, Chip } from './ui'

export function EtiquetaEvidencia({
  clue,
  locations,
  shared = false,
  onShare,
}: {
  clue: Clue
  locations: Location[]
  shared?: boolean
  onShare?: () => void
}) {
  const place = locations.find((l) => l.id === clue.locationId)
  const isPrivate = (clue.unlock.privateTo ?? []).length > 0
  return (
    <article className="relative bg-papel border border-evidencia/40 rounded-lg p-4 pt-5">
      <span className="absolute -top-2.5 left-3 bg-evidencia text-fondo font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm">
        {ES.clues.clue} · {ES.clues.types[clue.type]}
      </span>
      <h3 className="font-editorial text-lg leading-tight mb-2">{clue.title}</h3>
      <p className="text-sm leading-relaxed text-white/85 whitespace-pre-line">{clue.text}</p>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        {clue.timeRef && <Chip>⏱ {clue.timeRef}</Chip>}
        {place && (
          <Chip>
            {place.icon} {place.name}
          </Chip>
        )}
        {isPrivate && <Chip color="#C8372D">{shared ? ES.clues.shared : ES.clues.private}</Chip>}
      </div>
      {isPrivate && !shared && onShare && (
        <div className="mt-3">
          <Btn variant="ghost" className="w-full" onClick={onShare}>
            {ES.clues.shareAll}
          </Btn>
        </div>
      )}
    </article>
  )
}
