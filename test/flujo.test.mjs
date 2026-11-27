// Prueba de punta a punta en modo simulado (no usa la red ni la clave del .env).
// Levanta el servidor con un directorio de datos temporal y recorre el flujo de una edición:
// crear, registrar un movimiento, verificar una botella, reclamarla y detectar la copia.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const PORT = 3999
const API = `http://localhost:${PORT}/api`
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lacre-test-'))
// PNG de 1×1 px como arte de la etiqueta.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
let server
let tokenId
let labels

before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: String(PORT), OPERATOR_ID: '', OPERATOR_KEY: '', ADMIN_PASSWORD: '', LACRE_DATA_DIR: dataDir, LACRE_SEED: 'off', PUBLIC_URL: `http://localhost:${PORT}` },
    stdio: 'ignore'
  })
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${API}/config`)).ok) return
    } catch {}
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('El servidor no arrancó')
})

after(() => {
  server?.kill()
  fs.rmSync(dataDir, { recursive: true, force: true })
})

const json = async (res) => ({ status: res.status, body: await res.json() })
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(json)

test('arranca en modo simulado', async () => {
  const { body } = await json(await fetch(`${API}/config`))
  assert.equal(body.mode, 'simulado')
})

test('la bodega lanza una edición de 6 botellas con regalía', async () => {
  const fd = new FormData()
  for (const [k, v] of Object.entries({ winery: 'Bodega Test', wine: 'Malbec Test', vintage: '2024', artist: 'Artista Test', bottles: '6', royaltyPct: '10' })) fd.append(k, v)
  fd.append('label', new Blob([PNG], { type: 'image/png' }), 'etiqueta.png')
  const { status, body } = await json(await fetch(`${API}/editions`, { method: 'POST', body: fd }))
  assert.equal(status, 200)
  assert.equal(body.edition.bottles, 6)
  assert.equal(body.edition.royaltyPct, 10)
  tokenId = body.edition.tokenId
})

test('valida los datos de la edición', async () => {
  const fd = new FormData()
  fd.append('winery', 'Sin vino ni artista')
  const { status } = await json(await fetch(`${API}/editions`, { method: 'POST', body: fd }))
  assert.equal(status, 400)
})

test('registra un movimiento en el libro de trazabilidad', async () => {
  const { status } = await post(`${API}/editions/${tokenId}/events`, { type: 'EMBOTELLADO', actor: 'Bodega Test', detail: 'Lote 1' })
  assert.equal(status, 200)
  const { body } = await json(await fetch(`${API}/editions/${tokenId}`))
  assert.deepEqual(body.events.map((e) => e.data.type), ['EDICION_CREADA', 'EMBOTELLADO'])
})

test('la hoja de impresión trae un QR y un código por botella', async () => {
  const { body } = await json(await fetch(`${API}/editions/${tokenId}/labels`))
  labels = body.labels
  assert.equal(labels.length, 6)
  assert.ok(labels.every((l) => /^[A-Z2-9]{6}$/.test(l.code)))
})

test('una botella nueva figura auténtica y sin reclamar', async () => {
  const { status, body } = await json(await fetch(`${API}/bottles/${tokenId}/2`))
  assert.equal(status, 200)
  assert.equal(body.claimed, false)
})

test('un código equivocado no reclama la botella', async () => {
  const { status } = await post(`${API}/bottles/${tokenId}/2/claim`, { account: '0.0.5555', code: 'ZZZZZZ' })
  assert.equal(status, 400)
})

test('el reclamo con el código correcto entrega la botella', async () => {
  const code = labels.find((l) => l.serial === 2).code
  const { status } = await post(`${API}/bottles/${tokenId}/2/claim`, { account: '0.0.5555', code })
  assert.equal(status, 200)
  const { body } = await json(await fetch(`${API}/bottles/${tokenId}/2`))
  assert.equal(body.claimed, true)
  assert.equal(body.claimedBy, '0.0.5555')
  assert.ok(body.events.some((e) => e.data.type === 'BOTELLA_RECLAMADA'))
})

test('un segundo reclamo (QR copiado) es rechazado', async () => {
  const code = labels.find((l) => l.serial === 2).code
  const { status, body } = await post(`${API}/bottles/${tokenId}/2/claim`, { account: '0.0.7777', code })
  assert.equal(status, 409)
  assert.match(body.error, /ya fue reclamada/)
})

test('una botella inexistente devuelve 404', async () => {
  const { status } = await json(await fetch(`${API}/bottles/${tokenId}/99`))
  assert.equal(status, 404)
})
