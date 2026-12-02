import { ES } from '../i18n/es'
import { Label } from './ui'

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="shrink-0 w-7 h-7 rounded-full bg-tinta text-papel font-mono text-xs flex items-center justify-center">
            {i + 1}
          </span>
          <span className="text-[0.95rem] leading-snug">{s}</span>
        </li>
      ))}
    </ol>
  )
}

export function ComoSeJuega() {
  return (
    <div className="space-y-6">
      <p className="text-[1.05rem] leading-snug font-editorial italic">{ES.howTo.intro}</p>
      <div className="md:grid md:grid-cols-2 md:gap-6 space-y-6 md:space-y-0">
        <div>
          <Label>{ES.howTo.modeATitle}</Label>
          <Steps steps={ES.howTo.modeASteps} />
        </div>
        <div>
          <Label>{ES.howTo.modeBTitle}</Label>
          <Steps steps={ES.howTo.modeBSteps} />
        </div>
      </div>
      <p className="text-sm bg-resaltador/60 border-2 border-tinta rounded-lg p-3">💡 {ES.howTo.tip}</p>
    </div>
  )
}
