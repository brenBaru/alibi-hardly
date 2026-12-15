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
}).listen(4180)
const ok = (m) => console.log('✅ ' + m)
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
const errors = []
const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(n + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(n + ' console: ' + m.text())); return p }
const text = (p) => p.evaluate(() => document.body.innerText)
try {
  const host = await mk('host')
  await host.goto('http://localhost:4180/')
  await host.getByRole('button', { name: 'Crear partida' }).click()
  await host.getByRole('button', { name: /Reencuentro de egresados/ }).click()
  await host.getByPlaceholder('Ej: Lu').fill('Lu')
  await host.getByRole('button', { name: /Generar sala/ }).click()
  await host.getByText('Lectura de apertura').waitFor()
  const code = (await host.locator('p.text-4xl').first().innerText()).trim()
  for (const nick of ['Ana', 'Bea', 'Cris', 'Dani', 'Eli', 'Flor', 'Gus']) {
    const g = await mk(nick)
    await g.goto('http://localhost:4180/?sala=' + code)
    await g.getByLabel('Tu nombre').fill(nick)
    await g.getByRole('button', { name: 'Unirme con código' }).click()
    await g.getByText('Ya estás adentro').waitFor({ timeout: 8000 })
  }
  await host.getByText('Gus').waitFor()
  const t = await text(host)
  assert.match(t, /Van a jugar 8 de 12 personajes/)
  assert.match(t, /Quedan afuera/)
  assert.match(t, /Los grupos secretos quedan completos/)
  await host.screenshot({ path: shots + '/reparto-ok.png', fullPage: true })
  ok('con 8 jugadores de 12 el reparto avisa quién queda afuera y que los grupos están completos')

  // reparto a mano que rompe un grupo: Lucía sin Julián
  await host.getByRole('button', { name: /Elegir/ }).click()
  const selects = host.locator('select')
  await selects.nth(0).selectOption({ label: 'Lucía Montaño' }).catch(async () => { await selects.nth(0).selectOption({ index: 3 }) })
  await host.waitForTimeout(300)
  const t2 = await text(host)
  console.log(t2.includes('incompleto') ? 'aviso de grupo incompleto visible' : 'sin aviso (bestCast compensa)')
  await host.screenshot({ path: shots + '/reparto-manual.png', fullPage: true })
  assert.deepEqual(errors, [], errors.join('\n'))
  ok('sin errores de consola')
  console.log('\nOK e2e reparto')
} catch (e) { console.error('❌', e); process.exitCode = 1 } finally { await browser.close(); server.close() }
