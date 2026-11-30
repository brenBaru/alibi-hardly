import type { Clue, Location } from '../core/caseTypes'
import { ES } from '../i18n/es'
import { EtiquetaEvidencia } from './EtiquetaEvidencia'

export function PistasPanel({
  clues,
  locations,
  sharedClueIds,
  onShare,
}: {
  clues: Clue[]
  locations: Location[]
  sharedClueIds: string[]
  onShare?: (clueId: string) => void
}) {
  if (clues.length === 0) return <p className="text-white/60 text-sm">{ES.clues.none}</p>
  return (
    <div className="space-y-5 pt-2">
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
