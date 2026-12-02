// Genera archivos de texto con TODO el código del proyecto, para adjuntarlos al chat de Copilot.
// Uso: npm run contexto   →   crea la carpeta "contexto/"
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const OUT = 'contexto'
const MAX_BYTES = 80_000 // tamaño máximo por archivo, para que el chat los lea sin cortarlos
const EXT = new Set(['.ts', '.tsx', '.css', '.json', '.md', '.html', '.mjs'])
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', OUT, '.github'])
const SKIP_FILES = new Set(['package-lock.json', 'caso-001.json', 'case.schema.json'])

const walk = (dir) => {
  if (!existsSync(dir)) return []
  const found = []
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      if (!SKIP_DIRS.has(name)) found.push(...walk(full))
    } else if (!SKIP_FILES.has(name) && EXT.has(name.slice(name.lastIndexOf('.')))) found.push(full)
  }
  return found
}

const posix = (p) => relative('.', p).split(sep).join('/')
const block = (file) =>
  `================================================================\nARCHIVO: ${posix(file)}\n================================================================\n${readFileSync(file, 'utf8').trimEnd()}\n\n`

const GROUPS = [
  { name: '00-leeme-arquitectura', files: ['docs/CONTEXTO_COPILOT.md', 'docs/ARQUITECTURA.md', 'README.md'] },
  {
    name: '01-nucleo-estado-textos',
    files: [...walk('src/core'), ...walk('src/state'), ...walk('src/i18n'), 'src/App.tsx', 'src/main.tsx', 'src/index.css'],
  },
  { name: '02-componentes', files: walk('src/components') },
  { name: '03-pantallas', files: walk('src/screens') },
  { name: '04-config-y-scripts', files: ['index.html', 'vite.config.ts', 'package.json', 'public/cases/index.json', ...walk('scripts')] },
]

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT)
let total = 0
for (const g of GROUPS) {
  const files = g.files.filter((f) => existsSync(f))
  const parts = []
  let current = ''
  for (const f of files) {
    const b = block(f)
    if (current && Buffer.byteLength(current + b) > MAX_BYTES) { parts.push(current); current = '' }
    current += b
  }
  if (current) parts.push(current)
  parts.forEach((text, i) => {
    const name = parts.length > 1 ? `${g.name}-parte${i + 1}.txt` : `${g.name}.txt`
    writeFileSync(join(OUT, name), text, 'utf8')
    console.log(`📄 ${OUT}/${name}  (${Math.round(Buffer.byteLength(text) / 1024)} KB)`)
    total++
  })
}
console.log(`\n✅ Listo: ${total} archivos en la carpeta «${OUT}». Adjuntalos al chat de Copilot.`)
