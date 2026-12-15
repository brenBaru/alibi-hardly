import type { ReactNode } from 'react'
import type { Character } from '../core/caseTypes'
import type { Mark } from '../core/types'
import { ES } from '../i18n/es'
import { MarkChips } from './MarkChips'

export function Foto({ character, size = 64 }: { character: Character; size?: number }) {
  return (
    <div className="foto" style={{ width: size, height: size + 8 }}>
      {character.avatar.image ? (
        <img src={character.avatar.image} alt={character.name} className="w-full h-full object-cover" />
      ) : (
        <span style={{ background: `${character.avatar.color}55`, fontSize: size * 0.5 }}>{character.avatar.emoji}</span>
      )}
    </div>
  )
}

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
    <div className={`card card-hover p-3 pt-4 ${mark === 'liar' ? 'border-sello' : ''}`}>
      {mark === 'liar' && <span className="stamp stamp-slam absolute top-2 right-2 text-[10px]">{ES.notebook.liar}</span>}
      {mark === 'innocent' && (
        <span className="stamp stamp-ok stamp-slam absolute top-2 right-2 text-[10px]">{ES.notebook.innocent}</span>
      )}
      {mark === 'suspect' && (
        <span className="absolute top-2 right-2 bg-resaltador border-2 border-tinta rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider rotate-3">
          {ES.notebook.suspect}
        </span>
      )}
      <div className="flex items-start gap-3">
        <Foto character={character} />
        <div className={`min-w-0 pt-1 ${mark && mark !== 'none' ? 'pr-16' : 'pr-2'}`}>
          <h3 className="font-editorial text-lg font-bold leading-tight">{character.name}</h3>
          <p className="font-mono text-[11px] uppercase tracking-wide text-evidencia mt-0.5">{character.role}</p>
        </div>
      </div>
      <p className="text-[0.9rem] text-tinta/80 mt-3 leading-snug">{character.publicBio}</p>
      {onMark && (
        <div className="mt-3">
          <MarkChips value={mark ?? 'none'} onChange={onMark} />
        </div>
      )}
      {children}
    </div>
  )
}
