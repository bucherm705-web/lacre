import 'dotenv/config'
import crypto from 'node:crypto'
import path from 'node:path'
import express from 'express'
import multer from 'multer'
import QRCode from 'qrcode'
import { db, save, UPLOADS_DIR } from './lib/store.js'
import { storeImage, storeMetadata, usingIpfs, gateway } from './lib/ipfs.js'

const LIVE = Boolean(process.env.OPERATOR_ID && process.env.OPERATOR_KEY)
const ledger = LIVE ? await import('./lib/hedera.js') : await import('./lib/demo.js')
const { operatorId } = await ledger.init()

const PORT = Number(process.env.PORT || 3001)
const PUBLIC_URL = process.env.PUBLIC_URL || `http://localhost:${PORT}`
const ACCOUNT_RE = /^0\.0\.\d+$/
const MAX_BOTTLES = 100
const MAX_FAILED_CLAIMS = 8
const CHAIN_EVENTS = { EMBOTELLADO: 'Embotellado', DESPACHO: 'Despacho', VINOTECA: 'Llegada a punto de venta', CATA: 'Cata o evento' }

const app = express()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } })
app.use(express.json())
// La metadata y el arte de los NFT tienen que poder leerse desde exploradores y billeteras (HashScan, HashPack).
app.use('/media', (_req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); next() }, express.static(UPLOADS_DIR))
app.use(express.static(path.resolve('public'), { extensions: ['html'] }))

function requireWinery(req, res, next) {
  const pass = process.env.ADMIN_PASSWORD
  if (pass && req.get('x-admin-password') !== pass) return res.status(401).json({ error: 'Clave de la bodega incorrecta' })
  next()
}

const sha = (v) => crypto.createHash('sha256').update(v).digest('hex')
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = () => Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join('')
const findEdition = (tokenId) => db().editions.find((e) => e.tokenId === tokenId)
const imageUrl = (e) => (e.imageUri.startsWith('ipfs://') ? gateway(e.imageUri) : e.imageUri)
const bottleUrl = (tokenId, serial) => `${PUBLIC_URL}/botella?t=${encodeURIComponent(tokenId)}&s=${serial}`
db().editions ||= []

function publicEdition(e) {
  const states = Object.values(e.bottleState)
  return {
    tokenId: e.tokenId,
    topicId: e.topicId,
    winery: e.winery,
    wine: e.wine,
    varietal: e.varietal,
    vintage: e.vintage,
    region: e.region,
    artist: e.artist,
    artistAccount: e.artistAccount,
    labelStory: e.labelStory,
    bottles: e.bottles,
    claimed: states.filter((b) => b.claimedBy).length,
    royaltyPct: e.royaltyPct,
    royaltyCollector: e.royaltyCollector,
    royaltyFallback: Boolean(e.royaltyFallback),
    image: imageUrl(e),
    imageHash: e.imageHash,
    metadataUri: e.metadataUri,
    createdAt: e.createdAt,
    links: { token: ledger.explorer.token(e.tokenId), topic: ledger.explorer.topic(e.topicId), createTx: ledger.explorer.tx(e.createTx) }
  }
}

async function record(e, payload) {
  const ev = await ledger.submitEvent(e.topicId, payload)
  e.events.push({ ...ev, data: payload, consensusTimestamp: (Date.now() / 1000).toFixed(9) })
  save()
  return ev
}

async function eventsFor(e) {
  const chain = await ledger.getProvenance(e.topicId).catch(() => [])
  const fromChain = chain.length >= e.events.length
  return {
    fromChain,
    events: (fromChain ? chain : e.events).map((x) => ({ ...x, link: x.transactionId ? ledger.explorer.tx(x.transactionId) : null }))
  }
}

// Hedera es la fuente de verdad: si el índice local se perdió (por ejemplo, al reiniciar el
// servidor), el estado de cada reclamo se reconstruye desde los mensajes del topic HCS.
function syncClaims(e, events) {
  let changed = false
  for (const x of events) {
    const d = x.data
    if (d?.type !== 'BOTELLA_RECLAMADA') continue
    const b = e.bottleState[d.serial]
    if (b && !b.claimedBy) {
      b.claimedBy = d.to || d.actor
      b.claimedAt = d.date
      b.claimTx = d.transferTx
      changed = true
    }
  }
  if (changed) save()
}

app.get('/api/config', (_req, res) => {
  res.json({
    mode: ledger.mode,
    network: LIVE ? 'Hedera Testnet' : 'Simulación local',
    operatorId,
    ipfs: usingIpfs(),
    operatorLink: ledger.explorer.account(operatorId),
    eventTypes: CHAIN_EVENTS
  })
})

app.get('/api/editions', (_req, res) => res.json(db().editions.slice().reverse().map(publicEdition)))

// Crear edición: topic HCS de trazabilidad + colección NFT con regalía + un serial por botella.
app.post('/api/editions', requireWinery, upload.single('label'), async (req, res) => {
  try {
    const b = req.body
    const winery = String(b.winery || '').trim()
    const wine = String(b.wine || '').trim()
    const artist = String(b.artist || '').trim()
    const artistAccount = String(b.artistAccount || '').trim()
    const bottles = Math.floor(Number(b.bottles || 24))
    const royaltyPct = Math.min(Math.max(Number(b.royaltyPct || 10), 0), 50)
    if (!winery || !wine || !artist) return res.status(400).json({ error: 'Completá bodega, vino y artista' })
    if (!req.file) return res.status(400).json({ error: 'Subí la imagen de la etiqueta' })
    if (!(bottles >= 1 && bottles <= MAX_BOTTLES)) return res.status(400).json({ error: `La edición debe tener entre 1 y ${MAX_BOTTLES} botellas en el prototipo` })
    if (artistAccount && !ACCOUNT_RE.test(artistAccount)) return res.status(400).json({ error: 'La cuenta del artista debe tener el formato 0.0.12345' })

    const id = crypto.randomUUID().slice(0, 8)
    const imageHash = sha(req.file.buffer)
    const ext = path.extname(req.file.originalname || '.png') || '.png'
    const image = await storeImage(req.file.buffer, `${id}${ext}`, req.file.mimetype)

    const topic = await ledger.createProvenanceTopic(`Lacre: ${winery} ${wine}`)
    const token = await ledger.createEditionToken({
      name: `${wine} ${b.vintage || ''} — etiqueta de ${artist}`.replace(/\s+/g, ' '),
      symbol: 'LACRE',
      memo: `LACRE|topic:${topic.topicId}`,
      maxSupply: bottles,
      royaltyPct,
      collectorId: artistAccount || null
    })

    const metadata = {
      name: `${wine} ${b.vintage || ''}`.trim(),
      creator: artist,
      description: `Edición limitada de ${bottles} botellas de ${winery} con etiqueta de ${artist}. ${String(b.labelStory || '').slice(0, 300)}`,
      image: image.uri.startsWith('ipfs://') ? image.uri : `${PUBLIC_URL}${image.uri}`,
      type: req.file.mimetype,
      format: 'HIP412@2.0.0',
      properties: { winery, varietal: b.varietal || null, vintage: b.vintage || null, region: b.region || null, bottles, labelSha256: imageHash, traceTopic: topic.topicId, royaltyPct }
    }
    const metadataUri = await storeMetadata(metadata, id, PUBLIC_URL)
    const serials = await ledger.mintBottles(token.tokenId, metadataUri, bottles)

    const bottleState = {}
    for (const s of serials) {
      const code = newCode()
      bottleState[s] = { code, codeHash: sha(`${token.tokenId}:${s}:${code}`), claimedBy: null, claimedAt: null, claimTx: null, scans: 0, failed: 0 }
    }

    const edition = {
      id,
      tokenId: token.tokenId,
      topicId: topic.topicId,
      winery,
      wine,
      varietal: b.varietal || '',
      vintage: b.vintage || '',
      region: b.region || '',
      artist,
      artistAccount: artistAccount || null,
      labelStory: b.labelStory || '',
      bottles,
      royaltyPct,
      royaltyCollector: token.royaltyCollector,
      royaltyFallback: token.royaltyFallback || false,
      imageHash,
      imageUri: image.uri.startsWith('ipfs://') ? image.uri : image.httpUrl,
      metadataUri,
      createTx: token.transactionId,
      createdAt: new Date().toISOString(),
      bottleState,
      events: []
    }
    db().editions.push(edition)
    await record(edition, {
      v: 1,
      type: 'EDICION_CREADA',
      tokenId: token.tokenId,
      actor: winery,
      detail: `${bottles} botellas numeradas. Etiqueta de ${artist}, huella SHA-256 ${imageHash.slice(0, 16)}…`,
      bottles,
      labelSha256: imageHash,
      date: new Date().toISOString()
    })
    res.json({ ok: true, edition: publicEdition(edition) })
  } catch (err) {
    console.error(err)
    res.status(502).json({ error: `Hedera rechazó la operación: ${err.message}` })
  }
})

app.get('/api/editions/:tokenId', async (req, res) => {
  const e = findEdition(req.params.tokenId)
  if (!e) return res.status(404).json({ error: 'No hay ninguna edición con ese token' })
  const [{ events, fromChain }, info] = await Promise.all([eventsFor(e), ledger.getTokenInfo(e.tokenId).catch(() => null)])
  syncClaims(e, events)
  const bottles = Object.entries(e.bottleState).map(([serial, b]) => ({ serial: Number(serial), claimed: Boolean(b.claimedBy), scans: b.scans }))
  res.json({ edition: publicEdition(e), bottles, events, chain: info, verifiedOnChain: LIVE && Boolean(info) && fromChain })
})

// Hoja de impresión con QR y código secreto de cada botella. Solo para la bodega.
app.get('/api/editions/:tokenId/labels', requireWinery, (req, res) => {
  const e = findEdition(req.params.tokenId)
  if (!e) return res.status(404).json({ error: 'No hay ninguna edición con ese token' })
  res.json({
    edition: publicEdition(e),
    labels: Object.entries(e.bottleState).map(([serial, b]) => ({ serial: Number(serial), code: b.code || '······', url: bottleUrl(e.tokenId, serial), claimed: Boolean(b.claimedBy) }))
  })
})

app.post('/api/editions/:tokenId/events', requireWinery, async (req, res) => {
  try {
    const e = findEdition(req.params.tokenId)
    if (!e) return res.status(404).json({ error: 'No hay ninguna edición con ese token' })
    const type = String(req.body.type || '')
    if (!CHAIN_EVENTS[type]) return res.status(400).json({ error: 'Tipo de evento no válido' })
    const ev = await record(e, {
      v: 1,
      type,
      tokenId: e.tokenId,
      actor: String(req.body.actor || '').slice(0, 120),
      detail: String(req.body.detail || '').slice(0, 400),
      date: new Date().toISOString()
    })
    res.json({ ok: true, event: ev })
  } catch (err) {
    console.error(err)
    res.status(502).json({ error: `No se pudo registrar el evento: ${err.message}` })
  }
})

// Lo que ve quien escanea el QR de una botella.
app.get('/api/bottles/:tokenId/:serial', async (req, res) => {
  const e = findEdition(req.params.tokenId)
  const b = e?.bottleState[req.params.serial]
  if (!e || !b) return res.status(404).json({ error: 'Esta botella no existe en ninguna edición registrada' })
  b.scans += 1
  save()
  const [{ events }, owner] = await Promise.all([eventsFor(e), ledger.getOwner(e.tokenId, Number(req.params.serial)).catch(() => null)])
  syncClaims(e, events)
  res.json({
    edition: publicEdition(e),
    serial: Number(req.params.serial),
    claimed: Boolean(b.claimedBy),
    claimedBy: b.claimedBy,
    claimedAt: b.claimedAt,
    claimLink: b.claimTx ? ledger.explorer.tx(b.claimTx) : null,
    scans: b.scans,
    owner,
    events
  })
})

// Reclamo único: con el código oculto bajo la cápsula, el NFT de la botella pasa a la billetera del consumidor.
app.post('/api/bottles/:tokenId/:serial/claim', async (req, res) => {
  try {
    const e = findEdition(req.params.tokenId)
    const serial = Number(req.params.serial)
    const b = e?.bottleState[serial]
    if (!e || !b) return res.status(404).json({ error: 'Esta botella no existe en ninguna edición registrada' })
    syncClaims(e, (await eventsFor(e)).events)
    if (b.claimedBy) return res.status(409).json({ error: `Esta botella ya fue reclamada el ${new Date(b.claimedAt).toLocaleDateString('es-AR')}. Si la acabás de comprar sin abrir, puede ser una copia: avisale a la bodega.` })
    if (b.failed >= MAX_FAILED_CLAIMS) return res.status(423).json({ error: 'Esta botella quedó bloqueada por demasiados intentos. Contactá a la bodega.' })
    const account = String(req.body.account || '').trim()
    const code = String(req.body.code || '').trim().toUpperCase()
    if (!ACCOUNT_RE.test(account)) return res.status(400).json({ error: 'Tu cuenta Hedera debe tener el formato 0.0.12345' })
    if (sha(`${e.tokenId}:${serial}:${code}`) !== b.codeHash) {
      b.failed += 1
      save()
      return res.status(400).json({ error: 'El código no coincide. Está impreso debajo de la cápsula, tiene 6 caracteres.' })
    }
    b.claimedBy = account
    b.claimedAt = new Date().toISOString()
    save()
    let transfer
    try {
      transfer = await ledger.transferToBuyer(e.tokenId, serial, account)
    } catch (err) {
      b.claimedBy = null
      b.claimedAt = null
      save()
      throw err
    }
    b.claimTx = transfer.transactionId
    await record(e, {
      v: 1,
      type: 'BOTELLA_RECLAMADA',
      tokenId: e.tokenId,
      serial,
      actor: account,
      detail: `Botella ${serial} de ${e.bottles} reclamada por ${account}.${transfer.pending ? ' Pendiente de aceptación en la billetera.' : ''}`,
      to: account,
      transferTx: transfer.transactionId,
      date: b.claimedAt
    })
    res.json({ ok: true, pending: transfer.pending, link: ledger.explorer.tx(transfer.transactionId) })
  } catch (err) {
    console.error(err)
    res.status(502).json({ error: `No se pudo entregar el NFT: ${err.message}` })
  }
})

app.get('/api/qr/:tokenId/:serial.svg', async (req, res) => {
  const svg = await QRCode.toString(bottleUrl(req.params.tokenId, req.params.serial), { type: 'svg', margin: 1, color: { dark: '#231a1f', light: '#0000' } })
  res.type('image/svg+xml').send(svg)
})

app.listen(PORT, () => {
  console.log(`Lacre en ${PUBLIC_URL} — modo ${ledger.mode} — operador ${operatorId}${usingIpfs() ? ' — IPFS activo' : ''}`)
})
