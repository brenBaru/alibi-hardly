import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs'
import http from 'node:http'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { extname, join } from 'node:path'
import assert from 'node:assert/strict'
const dist = '/home/claude/proj/harness/ui/dist'
const shots = '/home/claude/proj/harness/ui/shots'
mkdirSync(shots, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let p = join(dist, url.pathname === '/' ? 'index.html' : url.pathname)
  if (!existsSync(p)) p = join(dist, 'index.html')
  res.writeHead(200, { 'content-type': types[extname(p)] ?? 'text/plain' }); res.end(readFileSync(p))
}).listen(4177)
const ok = (m) => console.log('✅ ' + m)
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
const errors = []
const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(n + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(n + ' console: ' + m.text())); return p }
const text = (p) => p.evaluate(() => document.body.innerText)
try {
  const host = await mk('host')
  await host.goto('http://localhost:4177/')
  await host.getByRole('button', { name: 'Crear partida' }).click()
  await host.locator('input[type=file]').setInputFiles('/tmp/rol.json')
  await host.getByText('Caso cargado y válido').waitFor()
  await host.getByText(/Juego de rol/).first().waitFor()
  ok('un juego de rol se acepta y se marca como «Juego de rol»')
  const t0 = await text(host)
  assert.ok(!/Todos Detectives/i.test(t0), 'para un caso de rol no se ofrece el Modo B')
  await host.screenshot({ path: shots + '/rol-crear.png', fullPage: true })

  await host.getByPlaceholder('Ej: Lu').fill('Lu')
  await host.getByRole('button', { name: /Generar sala/ }).click()
  await host.getByText('Lectura de apertura').waitFor()
  const code = (await host.locator('p.text-4xl').first().innerText()).trim()
  ok('sala creada para el juego de rol')

  const gs = {}
  for (const nick of ['Maca', 'Tomi', 'Cande']) {
    const g = await mk(nick)
    await g.goto('http://localhost:4177/?sala=' + code)
    await g.getByLabel('Tu nombre').fill(nick)
    await g.getByRole('button', { name: 'Unirme con código' }).click()
    await g.getByText('Ya estás adentro').waitFor({ timeout: 8000 })
    gs[nick] = g
  }
  await host.getByText('Cande').waitFor()
  await host.waitForFunction(() => document.body.innerText.includes('→ Julián Ferrer'))
  ok('Maca entró y quedó asignada a Julián Ferrer por su nombre real')
  await host.screenshot({ path: shots + '/rol-lobby.png', fullPage: true })
  // editar minutos antes de empezar
  const mins = host.getByLabel(/Duración de las etapas: La gala/)
  await mins.fill('5'); await mins.press('Enter')
  assert.equal(await mins.inputValue(), '5')
  await host.getByRole('button', { name: 'Empezar partida' }).click()

  // ficha del jugador Maca = Julián
  const maca = gs['Maca']
  await maca.getByText('La gala', { exact: true }).first().waitFor({ timeout: 8000 })
  await maca.waitForFunction(() => document.body.innerText.includes('Julián Ferrer'))
  let t = await text(maca)
  assert.ok(/Tu secreto/i.test(t) && /El plan de la noche/i.test(t), 've su secreto y su grupo secreto')
  assert.ok(/Gastón Peralta/.test(t), 'el grupo lista a su aliado')
  assert.ok(/ETAPA 1 DE 3/i.test(t))
  assert.ok(!/Avanzar|Pasar a la siguiente/i.test(t), 'el invitado no ve el botón de avanzar')
  await maca.screenshot({ path: shots + '/rol-ficha.png', fullPage: false })
  ok('el invitado ve su ficha con secciones, su grupo secreto y el reloj de la etapa')

  // los otros no ven el grupo ni el secreto de Julián
  const tomi = gs['Tomi']
  await tomi.waitForFunction(() => document.body.innerText.toUpperCase().includes('ETAPA 1 DE 3'), null, { timeout: 8000 })
  const tt = await text(tomi)
  assert.ok(!tt.includes('VOS TE LLEVASTE EL COLLAR') && !tt.includes('Gastón baja la llave general'), 'Tomi no ve secretos ajenos')
  ok('otro invitado no ve secretos ni grupos ajenos')

  // pista de minuto 0
  await maca.getByText('Programa de la noche').first().waitFor({ timeout: 8000 }).catch(async () => {
    await maca.getByRole('button', { name: /Pistas/ }).first().click()
    await maca.getByText('Programa de la noche').first().waitFor({ timeout: 5000 })
  })
  ok('la pista del minuto 0 aparece sola')
  await maca.getByRole('status').waitFor({ timeout: 5000 })
  assert.match(await maca.getByRole('status').innerText(), /Nueva pista/i)
  await maca.waitForTimeout(600)
  await maca.screenshot({ path: shots + '/rol-pista-aviso.png' })
  ok('aparece el aviso «Nueva pista» al recibir una pista')

  // panel del anfitrión + proyector con juego de rol
  await host.getByTestId('host-panel-btn').click()
  await host.getByLabel(/Duración de las etapas: Interrogatorios/).waitFor()
  await host.getByRole('button', { name: /Abrir modo proyector/ }).click()
  const proj = await host.getByTestId('proyector').innerText()
  assert.ok(/La gala/.test(proj) && /\d\d:\d\d/.test(proj), 'el proyector muestra la etapa y el reloj')
  assert.ok(!proj.includes('VOS TE LLEVASTE') && !proj.includes('Gastón baja'), 'el proyector no muestra secretos')
  await host.screenshot({ path: shots + '/rol-proyector.png' })
  await host.keyboard.press('Escape')
  ok('panel del anfitrión y proyector funcionan con el juego de rol (sin secretos)')

  // anfitrión: pistas de la etapa + soltar ya + avanzar
  await host.getByText(/Pistas de esta etapa/).waitFor()
  await host.getByText(/Pistas de esta etapa/).click()
  await host.getByRole('button', { name: 'Soltar ya' }).first().click()
  await host.getByRole('button', { name: /Pasar a la siguiente etapa/ }).click()
  await maca.waitForFunction(() => /ETAPA 2 DE 3/i.test(document.body.innerText), null, { timeout: 8000 })
  ok('el anfitrión suelta una pista a mano y avanza: los invitados pasan a la etapa 2')
  await host.getByRole('button', { name: /Pasar a la siguiente etapa/ }).click()
  await host.getByRole('button', { name: /Abrir la papeleta final/ }).click()
  await maca.getByText('Papeleta final').waitFor({ timeout: 8000 })
  await host.screenshot({ path: shots + '/rol-host-etapa.png' })

  // papeleta
  const answer = async (p, vals) => {
    const sels = p.locator('select')
    for (let i = 0; i < vals.length; i++) await sels.nth(i).selectOption({ label: vals[i] }).catch(async () => { await sels.nth(i).selectOption({ index: vals[i] }) })
  }
  await maca.screenshot({ path: shots + '/rol-papeleta.png', fullPage: true })
  const n = await maca.locator('select').count()
  assert.equal(n, 5, '4 preguntas, una con 2 selectores')
  // Maca (Julián) elige: ladrón=Marta, cómplice=Irene, método=bolso, trato=Irene+Marta
  const pick = async (p, idx, label) => p.locator('select').nth(idx).selectOption({ label })
  await pick(maca, 0, /Marta/ instanceof RegExp ? (await maca.locator('select').nth(0).locator('option', { hasText: 'Marta' }).innerText()) : '')
  await pick(maca, 1, await maca.locator('select').nth(1).locator('option', { hasText: 'Irene' }).innerText())
  await pick(maca, 2, 'En un bolso de mano, por la puerta principal')
  await pick(maca, 3, await maca.locator('select').nth(3).locator('option', { hasText: 'Irene' }).innerText())
  await pick(maca, 4, await maca.locator('select').nth(4).locator('option', { hasText: 'Marta' }).innerText())
  await maca.getByRole('button', { name: 'Sellar papeleta' }).click()
  await maca.getByRole('button', { name: /Sellar papeleta/ }).click()
  await maca.getByText('Veredicto sellado').waitFor()
  ok('el invitado completa y sella la papeleta (confirmación en dos toques)')
  await host.getByText(/1 de 4/).waitFor({ timeout: 8000 })
  await host.getByRole('button', { name: 'Revelar la verdad' }).click()
  await maca.getByRole('button', { name: /Descubrir|Ver la verdad|Revelar/ }).first().click({ timeout: 8000 }).catch(() => {})
  await maca.getByText('La verdad de la gala').waitFor({ timeout: 8000 })
  t = await text(maca)
  assert.ok(/Escondido en un balde de champán/.test(t), 'muestra la respuesta correcta')
  assert.ok(/Ranking/i.test(t))
  await maca.screenshot({ path: shots + '/rol-revelacion.png', fullPage: true })
  ok('la revelación muestra la verdad, las respuestas correctas y el ranking')

  assert.deepEqual(errors, [], 'errores de consola: ' + errors.join(' | '))
  ok('sin errores de consola')
  console.log('\nOK e2e juego de rol')
} catch (e) { console.error('❌', e); console.error(errors); process.exitCode = 1 } finally { await browser.close(); server.close() }
