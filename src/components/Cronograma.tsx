import type { Location, Statement } from '../core/caseTypes'
import { ES } from '../i18n/es'
import { SelloMiente } from './SelloMiente'

const PALETTE = ['#E3B341', '#6B9080', '#3D5A80', '#F28482', '#9D4EDD', '#84A59D', '#C8372D', '#8E9AAF']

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
        <span key={l.id} className="flex items-center gap-1 font-mono text-[10px] text-white/70">
          <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: locationColor(locations, l.id) }} />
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
      <div className="flex h-5 rounded overflow-hidden bg-white/5">
        {sorted.map((s) => (
          <div
            key={s.id}
            title={`${s.from}–${s.to}`}
            className={`h-full ${stamped.includes(s.id) ? 'outline outline-2 -outline-offset-2 outline-sello' : ''}`}
            style={{
              width: `${((toMin(s.to) - toMin(s.from)) / total) * 100}%`,
              background: locationColor(locations, s.locationId),
              opacity: 0.85,
            }}
          />
        ))}
      </div>
      <div className="flex justify-between font-mono text-[10px] text-white/50 mt-1">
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
              className={`bg-papel rounded-lg p-3 border-l-4 ${isStamped ? 'border-sello' : 'border-white/10'}`}
              style={!isStamped ? { borderLeftColor: locationColor(locations, s.locationId) } : undefined}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-xs text-evidencia">
                  {s.from} – {s.to}
                </span>
                <span className="font-mono text-[11px] text-white/70">
                  {place?.icon} {place?.name}
                </span>
              </div>
              {showTruth && <p className="font-mono text-[10px] uppercase tracking-wider text-white/40">{ES.dossier.yourVersion}</p>}
              <p className="text-sm leading-snug">{s.claimedActivity}</p>
              {showTruth && !s.isTrue && (
                <div className="mt-2 rounded border border-sello/60 bg-sello/10 p-2">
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
