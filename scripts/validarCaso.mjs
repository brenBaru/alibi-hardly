// Uso: npm run caso:validar -- ruta/al/caso.json
import { readFileSync } from 'node:fs'
import { validateCase } from '../src/core/validateCase.js'

const file = process.argv[2]
if (!file) {
  console.log('Falta el archivo. Ejemplo: npm run caso:validar -- public/cases/caso-001.json')
  process.exit(1)
}
let data
try {
  data = JSON.parse(readFileSync(file, 'utf8'))
} catch (e) {
  console.log('❌ No se pudo leer el archivo como JSON: ' + e.message)
  process.exit(1)
}
const { errors, warnings, summary } = validateCase(data)
if (summary) {
  console.log(`\n📁 ${summary.title}`)
  console.log(`   Jugadores: ${summary.players.min}-${summary.players.max} (Modo A hasta ${summary.maxModeA}, Modo B hasta ${summary.maxModeB})`)
  console.log(`   ${summary.characters} personajes · ${summary.clues} pistas · ${summary.documents} documentos · ${summary.lies} mentiras · ${summary.durationMin} min\n`)
}
for (const w of warnings) console.log('⚠️  ' + w)
for (const e of errors) console.log('❌ ' + e)
console.log(errors.length === 0 ? `\n🎉 CASO VÁLIDO${warnings.length ? ` (con ${warnings.length} aviso/s)` : ''}` : `\n⛔ ${errors.length} error(es): corregilos y volvé a validar.`)
process.exit(errors.length === 0 ? 0 : 1)
