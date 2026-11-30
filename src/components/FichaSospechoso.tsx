import type { ReactNode } from 'react'
import type { Character } from '../core/caseTypes'
import type { Mark } from '../core/types'
import { MarkChips } from './MarkChips'

export function FichaSospechoso({
  character,
  mark,
  onMark,
  children,
}: {
  character: Character
  mark?: Mark
  onMark?: (m: Mark) => void
  children?: ReactNode
}) {
  return (
    <div className="bg-papel border border-white/10 rounded-lg p-3" style={{ borderTopColor: character.avatar.color, borderTopWidth: 3 }}>
      <div className="flex items-start gap-3">
        <div
          className="w-12 h-12 shrink-0 rounded-full flex items-center justify-center text-2xl"
          style={{ background: `${character.avatar.color}33` }}
        >
          {character.avatar.emoji}
        </div>
        <div className="min-w-0">
          <h3 className="font-editorial text-lg leading-tight">{character.name}</h3>
          <p className="font-mono text-[11px] uppercase tracking-wide text-evidencia">{character.role}</p>
        </div>
      </div>
      <p className="text-sm text-white/75 mt-2 leading-snug">{character.publicBio}</p>
      {onMark && (
        <div className="mt-3">
          <MarkChips value={mark ?? 'none'} onChange={onMark} />
        </div>
      )}
      {children}
    </div>
  )
}
