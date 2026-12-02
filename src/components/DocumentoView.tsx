import type { CaseDocument, Character } from '../core/caseTypes'

const KIND_LABEL: Record<CaseDocument['kind'], string> = {
  chat: 'Chat',
  note: 'Nota',
  receipt: 'Comprobante',
  email: 'Mail',
  photo_caption: 'Foto / historia',
  log: 'Registro',
}

export function DocumentoView({ doc, characters }: { doc: CaseDocument; characters: Character[] }) {
  const who = (id: string) => characters.find((c) => c.id === id)
  return (
    <details className="card card-hover open:border-evidencia open:shadow-lg">
      <summary className="cursor-pointer list-none p-3 flex items-center justify-between gap-2 rounded-md hover:bg-tinta/5 transition">
        <span className="font-editorial text-base font-bold leading-tight">{doc.title}</span>
        <span className="font-mono text-[10px] uppercase tracking-widest text-evidencia shrink-0">{KIND_LABEL[doc.kind]}</span>
      </summary>
      <div className="px-3 pb-3">
        {doc.content.messages && (
          <div className="space-y-2">
            {doc.content.messages.map((m, i) => {
              const c = who(m.fromCharacterId)
              return (
                <div key={i} className="rounded-lg bg-tinta/5 border border-tinta/10 p-2">
                  <div className="flex justify-between font-mono text-[10px] text-tinta/60 mb-0.5">
                    <span>
                      {c?.avatar.emoji} {c?.name ?? m.fromCharacterId}
                    </span>
                    <span>{m.time}</span>
                  </div>
                  <p className="text-sm">{m.text}</p>
                </div>
              )
            })}
          </div>
        )}
        {doc.content.text && (
          <p className={`text-sm whitespace-pre-line leading-relaxed ${doc.kind === 'log' ? 'font-mono text-[12px]' : ''}`}>
            {doc.content.text}
          </p>
        )}
      </div>
    </details>
  )
}
