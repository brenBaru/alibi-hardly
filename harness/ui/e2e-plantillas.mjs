import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs'
import http from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'
const dist = '/home/claude/proj/harness/ui/dist'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let p = join(dist, url.pathname === '/' ? 'index.html' : url.pathname)
  if (!existsSync(p)) p = join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[extname(p)] ?? 'text/plain' }); res.end(readFileSync(p))
}).listen(4175)
const ok = (m) => console.log('✅ ' + m)
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] })
const errors = []
try {
  const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://localhost:4175/')
  await page.getByRole('button', { name: /Plantillas para armar tu caso/ }).click()
  const links = page.locator('a[download]')
  assert.equal(await links.count(), 5)
  for (let i = 0; i < 5; i++) {
    const href = await links.nth(i).getAttribute('href')
    const r = await page.evaluate(async (h) => { const x = await fetch(h); return [x.status, (await x.text()).length] }, href)
    assert.equal(r[0], 200, href); assert.ok(r[1] > 500, href + ' vacío')
  }
  ok('Home: 5 descargas disponibles y todas responden')
  const [dl] = await Promise.all([page.waitForEvent('download'), links.nth(1).click()])
  assert.equal(dl.suggestedFilename(), '2-convertir-mi-juego-de-rol.txt')
  ok('la descarga baja el archivo con su nombre')
  await page.getByRole('button', { name: /Copiar texto/ }).nth(1).click()
  await page.getByText('Copiado').waitFor()
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  assert.ok(clip.includes('juego de rol'), 'copió el texto')
  ok('«Copiar texto» deja la plantilla en el portapapeles')
  await page.screenshot({ path: '/home/claude/proj/harness/ui/shots/plantillas.png' })
  await page.keyboard.press('Escape')
  // desde Crear partida
  await page.getByRole('button', { name: 'Crear partida' }).click()
  await page.getByRole('button', { name: /Plantillas para armar tu caso/ }).click()
  assert.equal(await page.locator('a[download]').count(), 5)
  ok('Crear partida también muestra las plantillas')
  assert.deepEqual(errors, [])
  console.log('\nOK e2e plantillas')
} catch (e) { console.error('❌', e, errors); process.exitCode = 1 } finally { await browser.close(); server.close() }
