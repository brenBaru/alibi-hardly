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
}).listen(4178)
const ok = (m) => console.log('✅ ' + m)
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
const errors = []
const mk = async (n) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(n + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(n + ' console: ' + m.text())); return p }
const text = (p) => p.evaluate(() => document.body.innerText)
try {
  const host = await mk('host')
  await host.goto('http://localhost:4178/')
  await host.getByRole('button', { name: 'Crear partida' }).click()
  await host.getByRole('button', { name: /Armar mi propio caso/ }).click()
  await host.getByText('Empezar de una plantilla').waitFor()
  await host.screenshot({ path: shots + '/armar-inicio.png', fullPage: true })
  ok('el botón «Armar mi propio caso» abre el asistente con plantillas')

  // —— en blanco: la revisión marca lo que falta
  await host.getByRole('button', { name: /En blanco/ }).click()
  await host.getByRole('button', { name: /^7\. Revisión/ }).click()
  const t1 = await text(host)
  assert.match(t1, /Falta completar/)
  assert.match(t1, /Falta el título del caso/)
  assert.match(t1, /Falta la introducción/)
  assert.ok(await host.getByRole('button', { name: /Guardar y armar una partida/ }).isDisabled(), 'no se puede usar con errores')
  await host.screenshot({ path: shots + '/armar-revision-errores.png', fullPage: true })
  ok('un caso en blanco muestra qué falta y no deja usarlo')
  await host.getByRole('button', { name: 'Historia' }).first().click().catch(() => {})
  await host.getByRole('button', { name: /← Mis borradores/ }).click()

  // —— plantilla Robo: se edita y se usa
  await host.getByRole('button', { name: /Robo/ }).click()
  await host.getByLabel('Título del caso').fill('Mi robo de prueba')
  await host.getByRole('button', { name: /^2\. Personajes/ }).click()
  await host.getByLabel('Nombre real del invitado (opcional)').first().fill('Maca')
  await host.getByRole('button', { name: '+ Agregar personaje' }).click()
  assert.equal(await host.getByLabel('Nombre del personaje').count(), 5)
  await host.getByLabel('Nombre del personaje').nth(4).fill('Nico Vega')
  await host.getByLabel('Rol').nth(4).fill('Vecino')
  await host.getByLabel('Presentación (la ve todo el mundo)').nth(4).fill('Curioso.')
  await host.screenshot({ path: shots + '/armar-personajes.png' })
  await host.getByRole('button', { name: /^3\. Fichas/ }).click()
  await host.getByRole('button', { name: /Nico Vega/ }).click()
  await host.getByLabel('Texto').first().fill('Sos el vecino de al lado.')
  await host.getByLabel('Texto').nth(3).fill('Escuchaste ruidos en el depósito.')
  await host.getByRole('button', { name: '+ Agregar objetivo' }).click()
  await host.getByLabel('Objetivo').fill('Que nadie sepa que espiaste.')
  await host.screenshot({ path: shots + '/armar-fichas.png', fullPage: true })
  await host.getByRole('button', { name: /^4\. Grupos/ }).click()
  assert.match(await text(host), /Un grupo secreto es para los aliados/)
  await host.screenshot({ path: shots + '/armar-grupos.png', fullPage: true })
  await host.getByRole('button', { name: /^5\. Etapas/ }).click()
  await host.screenshot({ path: shots + '/armar-etapas.png', fullPage: true })
  await host.getByRole('button', { name: /^6\. Papeleta/ }).click()
  await host.screenshot({ path: shots + '/armar-papeleta.png', fullPage: true })
  await host.getByRole('button', { name: /^7\. Revisión/ }).click()
  await host.getByText('El caso está completo').waitFor({ timeout: 4000 }).catch(async () => { throw new Error('revisión: ' + (await text(host))) })
  assert.match(await text(host), /5 personajes/)
  await host.screenshot({ path: shots + '/armar-revision-ok.png', fullPage: true })
  ok('plantilla Robo: se editan personajes, fichas y objetivos, y la revisión da OK')

  // borrar un personaje que es respuesta correcta deja un error entendible
  await host.getByRole('button', { name: /^2\. Personajes/ }).click()
  await host.getByRole('button', { name: 'Quitar' }).nth(2).click() // Bruno (mozo, cómplice y miembro del grupo)
  await host.getByRole('button', { name: /^7\. Revisión/ }).click()
  const t2 = await text(host)
  assert.match(t2, /Falta completar/)
  assert.ok(!/pj_|grupo_|q_[a-z0-9]{4}/.test(t2), 'los mensajes no muestran ids técnicos: ' + t2)
  ok('al quitar a un personaje clave se avisa con nombres, sin ids técnicos')
  await host.getByRole('button', { name: /^6\. Papeleta/ }).click()
  for (const name of [/Valeria/, /Ignacio/]) void name
  // se vuelve a elegir respuesta: cambiar la pregunta 1 y 2 al primer personaje
  const firstAnswers = host.locator('div:has(> p:text-is("Respuesta correcta"))')
  void firstAnswers
  await host.getByRole('button', { name: /^2\. Personajes/ }).click()
  await host.getByRole('button', { name: '+ Agregar personaje' }).click() // vuelve a 5
  await host.getByLabel('Nombre del personaje').nth(4).fill('Bruno Salas')
  await host.getByLabel('Rol').nth(4).fill('Mozo')
  await host.getByLabel('Presentación (la ve todo el mundo)').nth(4).fill('Servicial.')

  // —— guardado automático: recargar y encontrar el borrador
  await host.waitForTimeout(900)
  await host.reload()
  await host.getByRole('button', { name: 'Crear partida' }).click()
  await host.getByRole('button', { name: /Armar mi propio caso/ }).click()
  await host.getByText(/Mi robo de prueba/).waitFor()
  ok('el borrador se guarda solo y reaparece al recargar')
  await host.getByText(/Mi robo de prueba/).click()
  await host.getByRole('button', { name: /^7\. Revisión/ }).click()
  await host.getByText(/Falta completar/).waitFor()
  await host.screenshot({ path: shots + '/armar-borrador.png' })
  await host.getByRole('button', { name: /← Mis borradores/ }).click()

  // —— plantilla Fiesta completa: guardar y armar la partida
  await host.getByRole('button', { name: /Fiesta de secretos/ }).click()
  await host.getByRole('button', { name: /^7\. Revisión/ }).click()
  await host.getByText('El caso está completo').waitFor()
  await host.getByRole('button', { name: /Guardar y armar una partida/ }).click()
  await host.getByText(/Juego de rol/).first().waitFor()
  assert.match(await text(host), /Fiesta de secretos/)
  await host.getByPlaceholder('Ej: Lu').fill('Lu')
  await host.getByRole('button', { name: /Generar sala/ }).click()
  await host.getByText('Lectura de apertura').waitFor()
  ok('«Guardar y armar una partida» deja el caso elegido y se crea la sala')

  // —— la partida arranca con el caso armado en el asistente
  const code = (await host.locator('p.text-4xl').first().innerText()).trim()
  const gs = []
  for (const nick of ['Ana', 'Bea', 'Cris']) {
    const g = await mk(nick)
    await g.goto('http://localhost:4178/?sala=' + code)
    await g.getByLabel('Tu nombre').fill(nick)
    await g.getByRole('button', { name: 'Unirme con código' }).click()
    await g.getByText('Ya estás adentro').waitFor({ timeout: 8000 })
    gs.push(g)
  }
  await host.getByText('Cris').waitFor()
  await host.getByRole('button', { name: /Empezar partida/ }).click()
  await gs[0].getByText(/Dossier confidencial/i).waitFor({ timeout: 10000 })
  await gs[0].screenshot({ path: shots + '/armar-partida.png' })
  ok('una invitada entra y recibe su ficha del caso armado con el asistente')
  assert.deepEqual(errors, [], 'errores de consola: ' + errors.join('\n'))
  ok('sin errores de consola')
  console.log('\nOK e2e armar caso')
} catch (e) {
  console.error('❌', e)
  process.exitCode = 1
} finally {
  await browser.close(); server.close()
}
