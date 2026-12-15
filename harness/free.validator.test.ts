import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateCase } from '../src/core/validateCase.js'
import { normalizeFree } from '../src/core/freeCase'

const raw = JSON.parse(readFileSync('/home/claude/proj/ejemplos/caso-rol-ejemplo.json', 'utf8'))
const ok = (m: string) => console.log('✅ ' + m)
const r = validateCase(raw)
assert.deepEqual(r.errors, [], r.errors.join(' | '))
assert.equal(r.summary?.characters, 6)
ok('el caso de ejemplo de rol es válido: ' + JSON.stringify(r.summary))
const norm = normalizeFree(raw)
assert.equal(validateCase(norm).errors.length, 0)
assert.equal(normalizeFree(norm), norm)
assert.equal(norm.clues.length, 9)
assert.equal(norm.clues.find((c) => c.id === 'p_camara')!.unlock.privateTo![0], 'rodolfo')
ok('normaliza y es idempotente')
const bad = (mut: (c: any) => void, frag: string) => {
  const c = JSON.parse(JSON.stringify(raw)); mut(c)
  const e = validateCase(c).errors.join(' | ')
  assert.ok(e.includes(frag), `esperaba «${frag}» en: ${e}`)
}
bad((c) => (c.answers.q_ladron = ['nadie']), 'no es un personaje')
bad((c) => delete c.answers.q_metodo, 'falta su respuesta correcta')
bad((c) => (c.groups[0].memberIds = ['julian']), 'al menos 2 integrantes')
bad((c) => (c.stages[0].drops[1].to = ['fantasma']), 'personaje inexistente')
bad((c) => (c.stages[0].durationMin = 0), 'durationMin')
bad((c) => (c.ballot[3].count = 3), 'count')
bad((c) => (c.characters[1].objectives[0].autoCheck.questionId = 'q_x'), 'autoCheck.questionId')
bad((c) => (c.stages[1].drops[0].id = 'p_programa'), 'está repetida')
bad((c) => (c.meta.players = { min: 7, max: 8 }), 'personajes')
bad((c) => (c.characters[0].sections = []), 'sections')
ok('10 errores típicos se detectan con mensaje claro')
