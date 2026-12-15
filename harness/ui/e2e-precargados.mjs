import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs'
import http from 'node:http'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'
const dist = '/home/claude/proj/harness/ui/dist', shots = '/home/claude/proj/harness/ui/shots'
mkdirSync(shots, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let p = join(dist, url.pathname === '/' ? 'index.html' : url.pathname)
  if (!existsSync(p)) p = join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[extname(p)] ?? 'text/plain' }); res.end(readFileSync(p))
}).listen(4179)
const ok = (m) => console.log('✅ ' + m)
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
const errors = []
const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(n + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(n + ' console: ' + m.text())); return p }
const text = (p) => p.evaluate(() => document.body.innerText)
try {
  const host = await mk('host')
  await host.goto('http://localhost:4179/')
  await host.getByRole('button', { name: 'Crear partida' }).click()
  await host.getByText('Reencuentro de egresados').waitFor()
  const t = await text(host)
  for (const n of ['La gala del collar', 'Noche de casino', 'Reencuentro de egresados', 'El testamento de los Alvear', 'Polo']) assert.ok(t.includes(n), 'falta ' + n)
  assert.ok((await host.getByText(/🎭 Juego de rol/).count()) >= 4, 'los juegos de rol traen su etiqueta')
  await host.screenshot({ path: shots + '/precargados-lista.png', fullPage: true })
  ok('la lista muestra los casos precargados, los de rol con su etiqueta')
  await host.getByRole('button', { name: /Reencuentro de egresados/ }).click()
  assert.ok(!/Todos Detectives/i.test(await text(host)), 'sin elegir modo para un juego de rol')
  await host.getByPlaceholder('Ej: Lu').fill('Lu')
  await host.getByRole('button', { name: /Generar sala/ }).click()
  await host.getByText('Lectura de apertura').waitFor()
  assert.match(await text(host), /Reencuentro de egresados/)
  await host.screenshot({ path: shots + '/precargados-lobby.png' })
  ok('un caso de rol precargado se elige y crea la sala sin pedir modo')
  // recargar el navegador del anfitrión: recupera la sala y el caso
  await host.reload()
  await host.getByText('Lectura de apertura').waitFor({ timeout: 10000 })
  ok('al recargar, la anfitriona vuelve a su sala con el caso precargado')
  assert.deepEqual(errors, [], errors.join('\n'))
  ok('sin errores de consola')
  console.log('\nOK e2e precargados')
} catch (e) { console.error('❌', e); process.exitCode = 1 } finally { await browser.close(); server.close() }
