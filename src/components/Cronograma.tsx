import type { Location, Statement } from '../core/caseTypes'
import { ES } from '../i18n/es'
import { SelloMiente } from './SelloMiente'

const PALETTE = ['#C2302B', '#1F4E9C', '#2F7D5A', '#D98E04', '#7A3E9D', '#0E7C86', '#8A5A44', '#5B6770']

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

export function locationColor(locations: Location[], id: string): string {
  const i = locations.findIndex((l) => l.id === id)
  return PALETTE[(i < 0 ? 0 : i) % PALETTE.length]
}

export function LocationLegend({ locations }: { locations: Location[] }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {locations.map((l) => (
        <span key={l.id} className="flex items-center gap-1 font-mono text-[11px] text-tinta/80">
          <span className="inline-block w-3 h-3 rounded-sm border border-tinta/40" style={{ background: locationColor(locations, l.id) }} />
          {l.icon} {l.name}
        </span>
      ))}
    </div>
  )
}

/** Franjas horarias proporcionales (una barra). */
export function TimelineStrip({
  statements,
  locations,
  start,
  end,
  stamped = [],
}: {
  statements: Statement[]
  locations: Location[]
  start: string
  end: string
  stamped?: string[]
}) {
  const total = toMin(end) - toMin(start)
  const sorted = [...statements].sort((a, b) => toMin(a.from) - toMin(b.from))
  return (
    <div>
      <div className="flex h-6 rounded overflow-hidden bg-tinta/10 border-2 border-tinta/70">
        {sorted.map((s) => (
          <div
            key={s.id}
            title={`${s.from}–${s.to}`}
            className={`h-full ${stamped.includes(s.id) ? 'outline outline-[3px] -outline-offset-2 outline-sello' : ''}`}
            style={{
              width: `${((toMin(s.to) - toMin(s.from)) / total) * 100}%`,
              background: locationColor(locations, s.locationId),
              opacity: 0.85,
            }}
          />
        ))}
      </div>
      <div className="flex justify-between font-mono text-[10px] text-tinta/60 mt-1">
        <span>{start}</span>
        <span>{end}</span>
      </div>
    </div>
  )
}

export function Cronograma({
  statements,
  locations,
  start,
  end,
  showTruth = false,
  stamped = [],
  onToggleStamp,
}: {
  statements: Statement[]
  locations: Location[]
  start: string
  end: string
  showTruth?: boolean
  stamped?: string[]
  onToggleStamp?: (statementId: string) => void
}) {
  const sorted = [...statements].sort((a, b) => toMin(a.from) - toMin(b.from))
  const loc = (id?: string) => locations.find((l) => l.id === id)

  return (
    <div className="space-y-4">
      <TimelineStrip statements={sorted} locations={locations} start={start} end={end} stamped={stamped} />
      <LocationLegend locations={locations} />
      <ol className="space-y-3">
        {sorted.map((s) => {
          const place = loc(s.locationId)
          const real = loc(s.trueLocationId)
          const isStamped = stamped.includes(s.id)
          return (
            <li
              key={s.id}
              className={`card card-hover p-3 border-l-[6px] ${isStamped ? 'border-l-sello' : ''}`}
              style={!isStamped ? { borderLeftColor: locationColor(locations, s.locationId) } : undefined}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-sm font-semibold text-evidencia">
                  {s.from} – {s.to}
                </span>
                <span className="font-mono text-[11px] text-tinta/75">
                  {place?.icon} {place?.name}
                </span>
              </div>
              {showTruth && <p className="font-mono text-[10px] uppercase tracking-wider text-tinta/50">{ES.dossier.yourVersion}</p>}
              <p className="text-sm leading-snug">{s.claimedActivity}</p>
              {showTruth && !s.isTrue && (
                <div className="mt-2 rounded border-2 border-dashed border-sello/70 bg-sello/10 p-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-sello mb-1">
                    {ES.dossier.reality} · {real?.icon} {real?.name}
                  </p>
                  <p className="text-sm leading-snug">{s.trueActivity}</p>
                </div>
              )}
              {onToggleStamp && (
                <div className="mt-2 flex justify-end">
                  <SelloMiente active={isStamped} onToggle={() => onToggleStamp(s.id)} />
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
