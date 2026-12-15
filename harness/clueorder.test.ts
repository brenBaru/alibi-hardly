import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeFree } from '../src/core/freeCase'
import { visibleClues } from '../src/core/gameLogic'
const c = normalizeFree(JSON.parse(readFileSync(new URL('../ejemplos/caso-rol-ejemplo.json', import.meta.url), 'utf8')))
const pub = c.clues.filter((x) => !(x.unlock.privateTo ?? []).length).map((x) => x.id)
const order = [pub[2], pub[0], pub[1]]
const s: any = { releasedClueIds: order, sharedClueIds: [], mode: 'A' }
const got = visibleClues(c, s, undefined).map((x) => x.id)
assert.deepEqual(got, order, 'se ordenan por destape (la nueva al final; el panel las invierte)')
console.log('✅ orden de pistas por destape')
