import { useState } from 'react'
import { Btn, Sheet } from './ui'
import { ES } from '../i18n/es'

const BASE = import.meta.env.BASE_URL
const ROL = [
  { key: 'rolAi', file: 'plantillas/rol-pedir-a-una-ia.txt', copy: true },
  { key: 'rolConvert', file: 'plantillas/rol-convertir-el-mio.txt', copy: true },
  { key: 'rolFormat', file: 'plantillas/rol-formato.txt', copy: true },
  { key: 'rolExample', file: 'plantillas/caso-rol-ejemplo.json', copy: false },
] as const
const CLASSIC = [
  { key: 'ai', file: 'plantillas/misterio-pedir-caso.txt', copy: true },
  { key: 'format', file: 'plantillas/formato-del-caso.txt', copy: true },
  { key: 'ex4', file: 'plantillas/caso-ejemplo-4.json', copy: false },
  { key: 'ex12', file: 'plantillas/caso-ejemplo-12.json', copy: false },
] as const
type Entry = (typeof ROL)[number] | (typeof CLASSIC)[number]

/** Botón + hoja con las plantillas y ejemplos para armar un caso propio. */
export function Plantillas({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState('')
  const [err, setErr] = useState('')
  const T = ES.templates

  const copy = async (key: string, file: string) => {
    setErr('')
    try {
      const text = await (await fetch(BASE + file)).text()
      await navigator.clipboard.writeText(text)
      setCopied(key)
      window.setTimeout(() => setCopied(''), 2500)
    } catch {
      setErr(T.copyFail)
    }
  }

  return (
    <>
      <Btn variant="quiet" className={className} onClick={() => setOpen(true)}>
        📎 {T.open}
      </Btn>
      <Sheet open={open} onClose={() => setOpen(false)} title={T.title}>
        <p className="text-sm text-tinta/80 mb-4">{T.intro}</p>
        {([
          [T.groupRol, ROL],
          [T.groupClassic, CLASSIC],
        ] as const).map(([title, list]) => (
          <section key={title} className="mb-6">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-evidencia mb-2">{title}</h3>
            <ul className="space-y-3">
              {(list as readonly Entry[]).map((f) => (
                <li key={f.key} className="card p-3">
                  <p className="font-semibold">{T.items[f.key].title}</p>
                  <p className="text-xs text-tinta/70 mt-1 mb-3">{T.items[f.key].desc}</p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={BASE + f.file}
                      download={f.file.split('/')[1]}
                      className="inline-flex items-center min-h-[40px] px-3 rounded border-2 border-tinta bg-resaltador font-mono text-[11px] uppercase active:scale-95"
                    >
                      ⬇ {T.download}
                    </a>
                    {f.copy && (
                      <button
                        type="button"
                        onClick={() => void copy(f.key, f.file)}
                        className="inline-flex items-center min-h-[40px] px-3 rounded border-2 border-tinta/60 font-mono text-[11px] uppercase active:scale-95"
                      >
                        {copied === f.key ? `✔ ${T.copied}` : `📋 ${T.copy}`}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {err && <p className="text-sm text-sello mt-3">{err}</p>}
        <Btn variant="ghost" className="w-full mt-5" onClick={() => setOpen(false)}>
          {ES.common.close}
        </Btn>
      </Sheet>
    </>
  )
}
