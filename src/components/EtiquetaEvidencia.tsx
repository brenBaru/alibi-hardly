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
    <article className="card card-hover p-4 pt-6 border-l-[7px] border-l-resaltador">
      <span className="absolute -top-3 left-3 bg-resaltador text-tinta border-2 border-tinta font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-sm -rotate-1">
        {ES.clues.clue} · {ES.clues.types[clue.type]}
      </span>
      {isPrivate && (
        <span className={`stamp absolute top-2 right-3 text-[10px] rotate-6 ${shared ? 'stamp-ok' : ''}`}>
          {shared ? ES.clues.shared : ES.clues.private}
        </span>
      )}
      <h3 className="font-editorial text-lg font-bold leading-tight mb-2 pr-20">{clue.title}</h3>
      <p className="text-[0.95rem] leading-relaxed text-tinta/90 whitespace-pre-line">{clue.text}</p>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        {clue.timeRef && <Chip>⏱ {clue.timeRef}</Chip>}
        {place && (
          <Chip>
            {place.icon} {place.name}
          </Chip>
        )}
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
