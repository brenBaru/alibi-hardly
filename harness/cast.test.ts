import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bestCast, castReport } from '../src/core/cast'
import { normalizeFree } from '../src/core/freeCase'
const manifest = JSON.parse(readFileSync('/home/claude/proj/public/cases/index.json', 'utf8')) as { file: string; rol?: boolean }[]
for (const m of manifest.filter((x) => x.rol)) {
  const c = normalizeFree(JSON.parse(readFileSync('/home/claude/proj/public/cases/' + m.file, 'utf8')))
  const { min, max } = c.meta.players
  const rows: string[] = []
  for (let n = min; n <= c.characters.length; n++) {
    const cast = bestCast(c, n)
    assert.equal(cast.length, n)
    const r = castReport(c, cast)
    rows.push(`${n}${r.brokenGroups.length || r.missingAnswers.length ? '⚠' : '✓'}`)
    assert.ok(r.brokenGroups.length === 0, `${m.file} con ${n} jugadores deja grupos rotos: ${JSON.stringify(r.brokenGroups)}`)
    assert.ok(r.missingAnswers.length === 0, `${m.file} con ${n} jugadores deja sin jugar a quien tiene la respuesta: ${JSON.stringify(r.missingAnswers)}`)
  }
  console.log('✅', m.file, `(${min}-${max}):`, rows.join(' '))
}
// reparto forzado: si la anfitriona fija un personaje, entra y el resto se ajusta
const c = normalizeFree(JSON.parse(readFileSync('/home/claude/proj/public/cases/caso-rol-casino.json', 'utf8')))
const cast = bestCast(c, 6, ['rocio'])
assert.ok(cast.includes('rocio') && cast.length === 6)
assert.ok(castReport(c, cast).brokenGroups.length === 0)
const bad = castReport(c, ['dante', 'ofelia', 'vera', 'gonzalo', 'rocio', 'lucas'])
assert.deepEqual(bad.brokenGroups.map((g) => g.id), ['el_golpe', 'credito'])
assert.ok(bad.missingAnswers.some((a) => a.name === 'Alma Cruz'))
console.log('✅ reparto forzado y detección de grupos rotos')
