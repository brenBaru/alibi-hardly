import type { Clue, Location } from '../core/caseTypes'
import { ES } from '../i18n/es'
import { EtiquetaEvidencia } from './EtiquetaEvidencia'

export function PistasPanel({
  clues,
  locations,
  sharedClueIds,
  onShare,
  wide = false,
  newIds = [],
}: {
  clues: Clue[]
  locations: Location[]
  sharedClueIds: string[]
  onShare?: (clueId: string) => void
  wide?: boolean
  newIds?: string[]
}) {
  if (clues.length === 0) return <p className="text-tinta/65 text-sm">{ES.clues.none}</p>
  return (
    <div className={`space-y-5 pt-3 ${wide ? 'lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-6' : ''}`}>
      {[...clues].reverse().map((c) => (
        <div key={c.id} className="relative">
          {newIds.includes(c.id) && (
            <span className="absolute -top-2 right-2 z-10 rounded-full bg-sello px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-papel shadow">
              {ES.rol.newTag}
            </span>
          )}
        <EtiquetaEvidencia
          clue={c}
          locations={locations}
          shared={sharedClueIds.includes(c.id)}
          onShare={onShare ? () => onShare(c.id) : undefined}
        />
        </div>
      ))}
    </div>
  )
}
