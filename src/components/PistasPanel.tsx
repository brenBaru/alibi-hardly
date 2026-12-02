import type { Clue, Location } from '../core/caseTypes'
import { ES } from '../i18n/es'
import { EtiquetaEvidencia } from './EtiquetaEvidencia'

export function PistasPanel({
  clues,
  locations,
  sharedClueIds,
  onShare,
  wide = false,
}: {
  clues: Clue[]
  locations: Location[]
  sharedClueIds: string[]
  onShare?: (clueId: string) => void
  wide?: boolean
}) {
  if (clues.length === 0) return <p className="text-tinta/65 text-sm">{ES.clues.none}</p>
  return (
    <div className={`space-y-5 pt-3 ${wide ? 'lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-6' : ''}`}>
      {[...clues].reverse().map((c) => (
        <EtiquetaEvidencia
          key={c.id}
          clue={c}
          locations={locations}
          shared={sharedClueIds.includes(c.id)}
          onShare={onShare ? () => onShare(c.id) : undefined}
        />
      ))}
    </div>
  )
}
